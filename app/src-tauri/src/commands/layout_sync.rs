//! Folder layout backup commands.
//!
//! The folder tree (parent links, order, groups) is local state, so a new
//! device shows every folder at the top level. These commands store the tree in
//! the account's own Saved Messages and read it back.

use tauri::{AppHandle, State};

use crate::commands::fs::{file_mutation_account, folder_client};
use crate::db::DbConnection;
use crate::TelegramState;

/// Saves the current folder layout into Saved Messages (one marked message).
#[tauri::command]
pub async fn cmd_backup_folder_layout(
    app: AppHandle,
    owner_id: Option<String>,
    state: State<'_, TelegramState>,
    db_pool: State<'_, DbConnection>,
) -> Result<u64, String> {
    let account = file_mutation_account(&app, owner_id.as_deref())?;
    let client = folder_client(state.inner(), &account).await?;
    crate::folder_layout_sync::backup(&client, db_pool.inner(), &account).await
}

/// Applies the newest Saved Messages snapshot, replacing the local layout.
#[tauri::command]
pub async fn cmd_restore_folder_layout(
    app: AppHandle,
    owner_id: Option<String>,
    state: State<'_, TelegramState>,
    db_pool: State<'_, DbConnection>,
) -> Result<usize, String> {
    let account = file_mutation_account(&app, owner_id.as_deref())?;
    let client = folder_client(state.inner(), &account).await?;
    let restored = crate::folder_layout_sync::restore(&client, db_pool.inner(), &account).await?;
    crate::commands::notify_drive_changed(&app);
    Ok(restored)
}

/// Restores only on a device that has no parent links yet (first start).
#[tauri::command]
pub async fn cmd_auto_restore_folder_layout(
    app: AppHandle,
    owner_id: Option<String>,
    state: State<'_, TelegramState>,
    db_pool: State<'_, DbConnection>,
) -> Result<Option<usize>, String> {
    let account = file_mutation_account(&app, owner_id.as_deref())?;
    let client = folder_client(state.inner(), &account).await?;
    let restored =
        crate::folder_layout_sync::restore_when_empty(&client, db_pool.inner(), &account).await?;
    if restored.is_some() {
        crate::commands::notify_drive_changed(&app);
    }
    Ok(restored)
}
