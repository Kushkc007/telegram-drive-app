P = 'src/components/desktop/dashboard/SettingsModal.tsx'
s = open(P, encoding='utf-8').read()

# import the layout helpers next to the supporter context import
anchor = "import { useSupporter } from '../../../context/SupporterContext';"
assert anchor in s
if 'folderLayoutSync' not in s:
    s = s.replace(
        anchor,
        anchor + "\nimport { backupFolderLayout, restoreFolderLayout } from '../../../services/folderLayoutSync';",
        1,
    )

# add a section right after the performance section
target = """                            </section>
                            {/* Transfers Section */}"""
assert target in s
section = """                            </section>
                            {/* Folder layout backup Section */}
                            <section className="settings-group" aria-labelledby="desktop-folder-layout-backup">
                                <h3 id="desktop-folder-layout-backup" className="text-xs font-semibold text-telegram-subtext uppercase tracking-wider flex items-center gap-2">
                                    <FolderTree className="w-3.5 h-3.5" />
                                    Folder layout backup
                                </h3>
                                <p className="px-1 pb-2 text-xs text-telegram-subtext">
                                    Folder channels already live in Telegram. Their parents, order and groups are stored on this device, so this copy lets another device rebuild the same tree. It is saved in your own Saved Messages.
                                </p>
                                <div className="flex flex-wrap gap-2 px-1">
                                    <button
                                        type="button"
                                        className="rounded-lg bg-telegram-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                        disabled={layoutBackupBusy}
                                        onClick={() => {
                                            setLayoutBackupBusy(true);
                                            void backupFolderLayout()
                                                .then(() => toast.success('Folder layout saved to your Saved Messages.'))
                                                .catch(error => toast.error(`Folder layout was not saved: ${String(error)}`))
                                                .finally(() => setLayoutBackupBusy(false));
                                        }}
                                    >
                                        Back up layout
                                    </button>
                                    <button
                                        type="button"
                                        className="rounded-lg border border-telegram-border px-3 py-2 text-xs font-semibold text-telegram-text disabled:opacity-60"
                                        disabled={layoutBackupBusy}
                                        onClick={() => {
                                            setLayoutBackupBusy(true);
                                            void restoreFolderLayout()
                                                .then(count => toast.success(`Folder layout restored for ${count} folders.`))
                                                .catch(error => toast.error(`Folder layout was not restored: ${String(error)}`))
                                                .finally(() => setLayoutBackupBusy(false));
                                        }}
                                    >
                                        Restore layout
                                    </button>
                                </div>
                            </section>
                            {/* Transfers Section */}"""
s = s.replace(target, section, 1)

# state flag for the two buttons
state_anchor = "    const { status: supporterStatus } = useSupporter();"
assert state_anchor in s
s = s.replace(
    state_anchor,
    state_anchor + "\n    const [layoutBackupBusy, setLayoutBackupBusy] = useState(false);",
    1,
)

open(P, 'w', encoding='utf-8').write(s)
print('settings section added')
