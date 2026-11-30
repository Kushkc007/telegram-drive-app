# Telegram Drive — desktop build

A local-first file manager for the files you keep in your own Telegram account.
Folders are real Telegram channels, files are real messages, and the app gives
you a desktop workspace on top: a folder tree, transfers, previews, encryption,
sync and sharing. Nothing is stored on anyone else's server.

![Telegram Drive home](Docs/screenshots/app-1.png)

**Windows** installer · **macOS** Apple Silicon zip · **macOS** Intel tar.gz
Version **4.2.0** — [download the latest release](https://github.com/Kushkc007/telegram-drive-app/releases/latest)

---

## What this build adds

This fork is maintained by [@Kushkc007](https://github.com/Kushkc007) and focuses
on the folder and download workflow. Everything below was added or fixed here:

| Improvement | What it does |
| --- | --- |
| **Download a folder, not just files** | Right-click any folder → *Download folder*. The whole tree is collected recursively, so a parent folder brings every nested child with it. |
| **Bulk download keeps going** | Selecting a folder plus files in one action now downloads that folder's contents instead of silently doing nothing. One unreadable file no longer cancels the rest of the batch, and failures are reported per item. |
| **Move a child folder out** | *Move folder* in the folder menu opens the tree picker, so a nested folder can be promoted to a top-level folder or moved under any other folder. |
| **Home tiles stay readable** | The “My folders” grid keeps **four tiles per row**, so Windows never stretches a card across the whole width. |
| **File-type tiles open the library** | Clicking *Images*, *Videos*, *Audio*, *Documents* or *Other* on the home screen opens the workspace already filtered to that type across the whole drive. |
| **Accurate move feedback** | After a move the stored layout is read back, so a no-op or a refused move reports the real result instead of a success toast. |
| **Folder layout backup** | Parent links, order, groups and colours are local state. *Settings → General → Folder layout backup* mirrors them into your own **Saved Messages**; a new device restores the tree automatically on first start, or manually from the same panel. |
| **Faster start** | The supporter check is bounded, so a slow entitlement read can no longer leave the app on “Checking sponsor access”. |

| | |
|---|---|
| ![Folder view](Docs/screenshots/app-2.png) | ![Settings and tools](Docs/screenshots/app-3.png) |

## Features

**Files and folders**
- Browse Saved Messages and every channel as folders, with a nested folder tree in the sidebar.
- Create, rename, colour, group, move, copy, share and delete folders; move folders between parent levels.
- Upload individual files, whole folders (structure preserved), dropped files and remote URLs.
- Multi-select with bulk download, bulk move, bulk delete and bulk share links.
- Trash with restore, search across the account, smart views (recents, favourites, pinned, offline, large, old, duplicates) and per-type library filters.

**Transfers**
- Queue with pause, resume, cancel, retry and retry-failed, plus bandwidth and concurrency controls.
- Strict ordered uploads or concurrent uploads, upload defaults per folder, resumable transfers and transfer activity history.
- Progress for folders that are still indexing, and clear per-item error reporting.

**Viewing**
- Inline previews for images, video, audio, PDF and text, HLS playback, media streaming without a full download, archive browsing and HEIC preview support.
- Keep files offline for a trip or a disconnected session.

**Security and privacy**
- Optional client-side encryption for uploads (vault), with recovery material and a documented format.
- Credentials and the Telegram session stay on the device; no server of ours sees your account or files.

**Sync and sharing**
- Folder sync between a local directory and Telegram, with a preview of planned changes.
- WebDAV and REST endpoints for other apps on the same machine.
- Public share links per folder or file, with an invite you can copy.

**Personalisation**
- 24 interface languages, dark theme, animated background, card scale, sort fields and many desktop preferences.

## Install

| Platform | Download | Notes |
| --- | --- | --- |
| **Windows x64** | [Installer](https://github.com/Kushkc007/telegram-drive-app/releases/download/v4.2.0/TelegramDrive-4.2.0-WINDOWS-setup.exe) | Installs to the usual Programs folder |
| **macOS — Apple Silicon** | [Zip](https://github.com/Kushkc007/telegram-drive-app/releases/download/v4.2.0/TelegramDrive-4.2.0-MAC-apple-silicon.zip) | Unzip and move `Telegram Drive.app` to Applications |
| **macOS — Intel** | [Tar.gz](https://github.com/Kushkc007/telegram-drive-app/releases/download/v4.2.0/TelegramDrive-4.2.0-MAC-intel.tar.gz) | For Intel-based Macs |

The macOS builds are ad-hoc signed, so the first launch needs **right-click → Open**, or:

```bash
xattr -dr com.apple.quarantine "/Applications/Telegram Drive.app"
```

## First-time setup

Telegram requires third-party clients to use their own API credentials. Create
one at [my.telegram.org](https://my.telegram.org) → *API development tools*, then
paste the **api_id** and **api_hash** into the login screen along with your phone
number and the login code. The credentials and session are stored on your device
only.

## Where your folder tree lives

Folder channels live in Telegram, so they follow your account to any device.
Which folder sits inside which parent — plus order, groups and colours — is local
state. This build mirrors that tree into your own Saved Messages so a second
device can rebuild it:

1. On the device where the tree is correct: **Settings → General → Folder layout backup → Back up layout**.
2. On the new device: sign in and open the same panel → **Restore layout** (a device with no parent links restores automatically on first start).

The backup is a single plain-text message in your Saved Messages; delete it and
the local tree is untouched.

## Build from source

```bash
cd app
npm ci
npm run build          # frontend
npm run tauri build    # desktop bundles for the host platform
```

Requirements: Node 20+, Rust stable, and the Tauri prerequisites for your
platform. Tests are end-to-end only:

```bash
npm test               # same suite as npm run test:e2e
```

See [Docs/TESTING.md](Docs/TESTING.md) for coverage boundaries and the native journey target.

## Documentation

- [Testing and coverage](Docs/TESTING.md)
- [Security policy](Docs/SECURITY.md) · [Privacy](Docs/PRIVACY.md)
- [Folder sync guide](Docs/SYNC_GUIDE.md) · [WebDAV guide](Docs/WEBDAV_GUIDE.md) · [REST API](Docs/REST_API_Documentation.md)
- [Encrypted format](Docs/TDENC2_FORMAT.md) · [Recovery drill](Docs/ENCRYPTION_RECOVERY_DRILL.md)
- [Supporter licence invariants](Docs/SUPPORTER_LICENSE_INVARIANTS.md) · [Supporter service](Docs/SUPPORTER_SERVICE.md) · [Terms](Docs/SUPPORTER_TERMS.md)
- [Changelog](Docs/CHANGELOG.md)

## Credits

Built on [Telegram Drive](https://github.com/caamer20/Telegram-Drive) by
Cameron Amer, which provides the Telegram client, transfers, encryption and the
supporter licensing model. This fork keeps that behaviour and adds the folder and
download work listed above.

Telegram Drive is not affiliated with Telegram. Use it with your own account and
follow Telegram's terms of service.
