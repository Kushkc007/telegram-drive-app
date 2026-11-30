import { invoke } from '@tauri-apps/api/core';

/**
 * Folder layout backup.
 *
 * Folder channels live in Telegram, but the parent/child tree only exists in
 * local storage. These helpers mirror the tree into the account's own Saved
 * Messages so a second device can rebuild it, and restore it on a fresh
 * device without touching a layout that was already arranged there.
 */

const BACKUP_DEBOUNCE_MS = 2000;

let backupTimer: number | undefined;
let backupInFlight = false;
let lastBackupAt: number | null = null;
let restoreAttempted = false;

export function lastLayoutBackupAt(): number | null {
    return lastBackupAt;
}

/** Saves the current folder tree. Resolves with the Telegram message id. */
export async function backupFolderLayout(): Promise<number> {
    const messageId = await invoke<number>('cmd_backup_folder_layout');
    lastBackupAt = Date.now();
    return messageId;
}

/** Applies the saved folder tree, replacing the local one. */
export async function restoreFolderLayout(): Promise<number> {
    return invoke<number>('cmd_restore_folder_layout');
}

/**
 * Restores the saved tree only when this device has no parent links yet.
 * Returns the restored folder count, or null when nothing was applied.
 */
export async function autoRestoreFolderLayout(): Promise<number | null> {
    if (restoreAttempted) return null;
    restoreAttempted = true;
    try {
        return await invoke<number | null>('cmd_auto_restore_folder_layout');
    } catch {
        // A device without a backup, or without a signed-in session, simply
        // keeps its own layout.
        return null;
    }
}

/**
 * Mirrors the tree after a layout change. Debounced because a drag or a bulk
 * move produces several commits, and failures stay silent: the local layout is
 * still authoritative and the next change retries.
 */
export function scheduleLayoutBackup(): void {
    if (backupTimer !== undefined) window.clearTimeout(backupTimer);
    backupTimer = window.setTimeout(() => {
        backupTimer = undefined;
        if (backupInFlight) return;
        backupInFlight = true;
        void backupFolderLayout()
            .catch(() => undefined)
            .finally(() => { backupInFlight = false; });
    }, BACKUP_DEBOUNCE_MS);
}
