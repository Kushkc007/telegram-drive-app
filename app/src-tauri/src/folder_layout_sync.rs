//! Folder layout cloud backup.
//!
//! Folder channels live in Telegram, but *which folder sits inside which
//! parent* (plus order, groups and colours) only exists in the local SQLite
//! layout. A new device therefore shows every folder at the top level.
//!
//! This module mirrors the layout into the account's own Saved Messages as a
//! single marked text message and restores it on a fresh device. Nothing is
//! uploaded anywhere except the user's own Telegram account, and the message is
//! plain JSON the user can delete at any time.

use grammers_client::Client;
use grammers_session::types::{PeerAuth, PeerId, PeerRef};
use serde::{Deserialize, Serialize};
use sqlite::State;

use crate::db::DbConnection;
use crate::folder_layout::SavedLayout;
use crate::workspace::AccountGuard;

/// Every snapshot starts with this marker so restore can find it again.
pub(crate) const LAYOUT_MARKER: &str = "TELEGRAM_DRIVE_LAYOUT_V1";
/// Recent Saved Messages inspected for an existing snapshot.
const SAVED_MESSAGE_SCAN: usize = 80;
/// A layout larger than this is not a layout we want to push through a message.
const MAX_PAYLOAD_BYTES: usize = 256 * 1024;

#[derive(Debug, Serialize, Deserialize)]
struct Snapshot {
    version: u32,
    saved_at: i64,
    layout: SavedLayout,
}

fn text(error: impl std::fmt::Display) -> String {
    error.to_string()
}

fn now_seconds() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|elapsed| elapsed.as_secs() as i64)
        .unwrap_or(0)
}

/// The Saved Messages peer of the signed-in account needs no access hash.
async fn self_peer(client: &Client) -> Result<PeerRef, String> {
    let me = client
        .get_me()
        .await
        .map_err(|error| format!("Signed-in account could not be read: {error}"))?;
    Ok(PeerRef {
        id: PeerId::user(me.bare_id()),
        auth: PeerAuth::default(),
    })
}

fn build_snapshot(connection: &sqlite::Connection) -> Result<Snapshot, String> {
    Ok(Snapshot {
        version: 1,
        saved_at: now_seconds(),
        layout: crate::folder_layout::read_tables(connection)?,
    })
}

async fn read_layout(db_pool: &DbConnection, account: &AccountGuard) -> Result<Snapshot, String> {
    let guard = account.clone();
    crate::db::with_connection(db_pool.clone(), move |connection| {
        guard.validate()?;
        crate::commands::folder_groups::prepare_layout(
            connection,
            Some(&(guard.root.clone(), Some(guard.owner))),
        )?;
        build_snapshot(connection)
    })
    .await
}

async fn replace_layout(
    db_pool: &DbConnection,
    account: &AccountGuard,
    layout: SavedLayout,
) -> Result<usize, String> {
    let guard = account.clone();
    let count = layout.folders.len();
    crate::db::with_connection(db_pool.clone(), move |connection| {
        guard.validate()?;
        crate::commands::folder_groups::prepare_layout(
            connection,
            Some(&(guard.root.clone(), Some(guard.owner))),
        )?;
        crate::folder_layout::write_tables(connection, &layout)
    })
    .await?;
    Ok(count)
}

/// Counts folders and how many of them already sit inside a parent folder.
async fn parents_known(
    db_pool: &DbConnection,
    account: &AccountGuard,
) -> Result<(i64, i64), String> {
    let guard = account.clone();
    crate::db::with_connection(db_pool.clone(), move |connection| {
        guard.validate()?;
        crate::commands::folder_groups::prepare_layout(
            connection,
            Some(&(guard.root.clone(), Some(guard.owner))),
        )?;
        let mut statement = connection
            .prepare("SELECT COUNT(*), SUM(CASE WHEN parent_id IS NOT NULL THEN 1 ELSE 0 END) FROM folder_metadata")
            .map_err(text)?;
        if statement.next().map_err(text)? != State::Row {
            return Ok((0, 0));
        }
        let total: i64 = statement.read(0).map_err(text)?;
        let with_parent: i64 = statement.read::<Option<i64>, _>(1).map_err(text)?.unwrap_or(0);
        Ok((total, with_parent))
    })
    .await
}

/// Writes the current layout into Saved Messages, editing the previous copy.
pub(crate) async fn backup(
    client: &Client,
    db_pool: &DbConnection,
    account: &AccountGuard,
) -> Result<u64, String> {
    let snapshot = read_layout(db_pool, account).await?;
    let payload = format!(
        "{LAYOUT_MARKER}\n{}",
        serde_json::to_string(&snapshot).map_err(text)?
    );
    if payload.len() > MAX_PAYLOAD_BYTES {
        return Err("The folder layout is too large to back up.".into());
    }

    let peer = self_peer(client).await?;
    let mut messages = client.iter_messages(peer).limit(SAVED_MESSAGE_SCAN);
    let mut existing = None;
    while let Some(message) = messages.next().await.map_err(text)? {
        if message.text().starts_with(LAYOUT_MARKER) {
            existing = Some(message.id());
            break;
        }
    }

    match existing {
        Some(id) => {
            client
                .edit_message(peer, id, payload)
                .await
                .map_err(|error| format!("Layout backup could not be updated: {error}"))?;
            Ok(id as u64)
        }
        None => {
            let sent = client
                .send_message(peer, payload)
                .await
                .map_err(|error| format!("Layout backup could not be saved: {error}"))?;
            Ok(sent.id() as u64)
        }
    }
}

/// Reads the newest snapshot from Saved Messages and applies it locally.
pub(crate) async fn restore(
    client: &Client,
    db_pool: &DbConnection,
    account: &AccountGuard,
) -> Result<usize, String> {
    let peer = self_peer(client).await?;
    let mut messages = client.iter_messages(peer).limit(SAVED_MESSAGE_SCAN);
    while let Some(message) = messages.next().await.map_err(text)? {
        let body = message.text();
        let Some(payload) = body.strip_prefix(LAYOUT_MARKER) else {
            continue;
        };
        let snapshot: Snapshot = serde_json::from_str(payload.trim())
            .map_err(|error| format!("The saved folder layout could not be read: {error}"))?;
        if snapshot.version != 1 {
            return Err(format!(
                "The saved folder layout uses version {}, which this build cannot restore.",
                snapshot.version
            ));
        }
        return replace_layout(db_pool, account, snapshot.layout).await;
    }
    Err("No folder layout backup was found in this account's Saved Messages.".into())
}

/// Restores only when this device has no hierarchy yet, so a normal start never
/// overwrites folders the user already arranged here.
pub(crate) async fn restore_when_empty(
    client: &Client,
    db_pool: &DbConnection,
    account: &AccountGuard,
) -> Result<Option<usize>, String> {
    let (total, with_parent) = parents_known(db_pool, account).await?;
    if total == 0 || with_parent > 0 {
        return Ok(None);
    }
    restore(client, db_pool, account).await.map(Some)
}
