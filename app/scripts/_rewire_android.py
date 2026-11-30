P = 'src/components/desktop/DesktopDashboard.tsx'
s = open(P, encoding='utf-8').read()

start = s.index("    // ---- Android only: touch shell")
end_marker = "    return (\n"
# the android block ends right before the component's main return
ret = s.rindex("\n" + end_marker)
block_span = (start, ret + 1)
old_block = s[start:block_span[1]]
assert 'androidShellContent' in old_block

new_block = '''    // ---- Android only: touch shell (bottom tabs, colourful cards, bottom sheet) ----
    const androidDriveFolders = folders.filter(folder => (folder.parent_id ?? null) === activeFolderId);
    const { data: androidTrashStats } = useQuery<TrashStats>({
        queryKey: ['trashStats'],
        queryFn: () => invoke<TrashStats>('cmd_get_trash_stats'),
        enabled: isAndroidPlatform,
        refetchInterval: 30000,
    });
    const { data: androidSharedFolders } = useQuery<SharedFolderInfo[]>({
        queryKey: ['sharedFolders'],
        queryFn: () => invoke<SharedFolderInfo[]>('cmd_list_shared_folders'),
        enabled: isAndroidPlatform,
        refetchInterval: 30000,
    });

    const androidFilesExplorer = (
        <FileExplorer
            key={accountId ?? 'signed-out'}
            folders={folders}
            files={displayedFiles}
            loading={search.enabled ? search.busy && !displayedFiles.length : isLoading && allFiles.length === 0}
            error={search.enabled ? null : error}
            showEmptyFolder={!filteringFiles && !search.enabled}
            viewMode={viewMode}
            selectedIds={selectedIds}
            activeFolderId={activeFolderId}
            onFileClick={handleFileClick}
            onDelete={handleFileOrFolderDelete}
            onDownload={(file) => {
                if (file.type === 'folder') {
                    void downloadFolders([file.id]);
                    return;
                }
                void queueDownload(file.id, file.name, sourceFolder(file, activeFolderId), file.size);
            }}
            onPreview={handlePreview}
            onManualUpload={handleManualUpload}
            onFolderUpload={handleFolderUpload}
            showFolderUpload
            onToggleSelection={handleToggleSelection}
            onShare={setShareFile}
            onRename={handleFileOrFolderRename}
            onFileMove={handleFileOrFolderMove}
            onCopy={handleFileOrFolderCopy}
            onProperties={(file) => setPropertiesTarget(file)}
            onFolderColor={(folder) => setColorTargetFolder(folder)}
            cardScale={cardScale}
            sortField={sortField}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            onToggleFavorite={(file) => void updateActivityFlag(file, 'favorite')}
            onTogglePinned={(file) => void updateActivityFlag(file, 'pinned')}
            syncProgress={search.enabled ? undefined : folderSyncProgress}
            selectionDisabled={isCrossFolderView}
        />
    );

    // Root files live in Saved Messages; the Drive root therefore lists folders
    // only and opens those files through their own entry.
    const androidShowFiles = activeFolderId !== null || androidSavedMessagesView;
    const androidBreadcrumb = androidSavedMessagesView && activeFolderId === null
        ? [{ id: null, name: 'Home' }, { id: null, name: 'Saved Messages' }]
        : breadcrumbPath;
    const androidFolderActions = {
        onOpen: (folder: TelegramFolder) => { setShowHome(false); setShowTrash(false); setActiveSmartView(null); setAndroidSavedMessagesView(false); setActiveFolderId(folder.id); },
        onDownload: (folder: TelegramFolder) => void downloadFolders([folder.id]),
        onMove: (folder: TelegramFolder) => setFolderMoveTarget({ id: folder.id, name: folder.name }),
        onCopy: (folder: TelegramFolder) => setFolderCopySource({ id: folder.id, name: folder.name }),
        onRename: (folder: TelegramFolder) => setRenameFolder({ id: folder.id, name: folder.name }),
        onColor: (folder: TelegramFolder) => setColorTargetFolder(folder),
        onShare: (folder: TelegramFolder) => {
            void handleExportFolderInvite(folder.id)
                .then(info => copyToClipboard(info.link))
                .then(() => toast.success(t('common.operation_succeeded')))
                .catch(() => toast.error(t('common.operation_failed')));
        },
        onProperties: (folder: TelegramFolder) => setPropertiesTarget({ ...(folder as unknown as TelegramFile), type: 'folder' }),
        onDelete: (folder: TelegramFolder) => void handleFileOrFolderDelete({ ...(folder as unknown as TelegramFile), type: 'folder' }),
    };

    const androidShellContent = (
        <Suspense fallback={<div className="flex h-full items-center justify-center bg-[#0b0a14]"><div className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent border-fuchsia-400" /></div>}>
            <LazyAndroidShell
                tab={androidTab}
                onTabChange={(next) => {
                    if (next === 'vault') { setShowVault(true); return; }
                    setAndroidTab(next);
                    setShowTrash(false);
                    setAndroidSavedMessagesView(false);
                    if (next === 'home') { setShowHome(true); setActiveSmartView(null); setActiveFolderId(null); }
                    if (next === 'drive') { setShowHome(false); setActiveSmartView(null); }
                }}
            >
                {showTrash ? (
                    <LazyTrashView
                        onClose={() => { setShowTrash(false); setAndroidTab('home'); setShowHome(true); }}
                        onRestored={() => { void queryClient.invalidateQueries({ queryKey: ['folders'] }); }}
                    />
                ) : androidTab === 'home' ? (
                    <LazyAndroidHomePage
                        driveStats={driveStatsForStats}
                        trashStats={androidTrashStats}
                        sharedCount={androidSharedFolders?.length ?? 0}
                        folderCount={folders.length}
                        userName={accountDisplayName}
                        searchTerm={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchHint={t('common.search_placeholder')}
                        onSync={() => void handleManualSync()}
                        isSyncing={isSyncing}
                        onFileTypeClick={(type) => {
                            setShowHome(false); setShowTrash(false); setActiveFolderId(null); setActiveSmartView(null);
                            setAndroidSavedMessagesView(false);
                            setSearchFilters({ ...DEFAULT_SEARCH_FILTERS, scope: 'all', type });
                        }}
                        onSmartViewClick={(view) => {
                            setShowHome(false); setShowTrash(false); setActiveFolderId(null); setActiveSmartView(view);
                        }}
                        onTrashClick={() => { setShowHome(false); setShowTrash(true); }}
                        onStorageStatsClick={() => setShowStorageStats(true)}
                        onSharedClick={() => {
                            setAndroidTab('drive'); setShowHome(false); setShowTrash(false);
                            setActiveSmartView(null); setActiveFolderId(null); setAndroidSavedMessagesView(false);
                        }}
                        onUploadFile={handleManualUpload}
                        onUploadFolder={handleFolderUpload}
                    />
                ) : androidTab === 'drive' ? (
                    <LazyAndroidDrivePage
                        folders={androidDriveFolders}
                        breadcrumb={androidBreadcrumb}
                        totals={(folder) => {
                            const agg = folderAggregates.get(folder.id);
                            return { files: agg?.files ?? 0, size: agg?.size ?? 0 };
                        }}
                        onCreateFolder={() => setCreateFolderRequest(value => value + 1)}
                        onUploadFile={handleManualUpload}
                        onUploadFolder={handleFolderUpload}
                        actions={androidFolderActions}
                        showFiles={androidShowFiles}
                        savedMessagesCount={activeFolderId === null ? displayedFiles.length : 0}
                        onOpenSavedMessages={() => { setShowHome(false); setShowTrash(false); setActiveSmartView(null); setActiveFolderId(null); setAndroidSavedMessagesView(true); }}
                        onNavigate={(folderId) => {
                            setShowHome(false); setShowTrash(false); setActiveSmartView(null);
                            setAndroidSavedMessagesView(false);
                            setActiveFolderId(folderId);
                        }}
                        filesNode={androidFilesExplorer}
                    />
                ) : (
                    <LazyAndroidSettingsPage
                        onStorageStats={() => setShowStorageStats(true)}
                        onSync={() => void handleManualSync()}
                        isSyncing={isSyncing}
                        onBackupLayout={() => {
                            void backupFolderLayout()
                                .then(() => toast.success('Folder layout saved to Saved Messages.'))
                                .catch(error => toast.error(`Layout was not saved: ${String(error)}`));
                        }}
                        onRestoreLayout={() => {
                            void restoreFolderLayout()
                                .then(count => { void refreshFolders(); toast.success(`Folder layout restored for ${count} folders.`); })
                                .catch(error => toast.error(`Layout was not restored: ${String(error)}`));
                        }}
                        onTrash={() => { setShowTrash(true); }}
                        onVault={() => setShowVault(true)}
                        onSignOut={() => void handleLogout()}
                    />
                )}
            </LazyAndroidShell>
        </Suspense>
    );

'''

s = s[:start] + new_block + s[block_span[1]:]

# new lazy imports + state + service imports
s = s.replace(
    "const LazyAndroidDrivePage = lazy(() => import('../android/AndroidLayout').then(module => ({ default: module.AndroidDrivePage })));",
    "const LazyAndroidDrivePage = lazy(() => import('../android/AndroidLayout').then(module => ({ default: module.AndroidDrivePage })));\n"
    "const LazyAndroidSettingsPage = lazy(() => import('../android/AndroidLayout').then(module => ({ default: module.AndroidSettingsPage })));",
    1,
)
s = s.replace(
    "import { scheduleLayoutBackup, autoRestoreFolderLayout } from '../../services/folderLayoutSync';",
    "import { scheduleLayoutBackup, autoRestoreFolderLayout, backupFolderLayout, restoreFolderLayout } from '../../services/folderLayoutSync';",
    1,
)

if 'androidSavedMessagesView' not in s.split('androidShellContent')[0]:
    state_anchor = "    const [androidTab, setAndroidTab] = useState<AndroidTab>('home');"
    assert state_anchor in s
    s = s.replace(state_anchor, state_anchor + "\n    const [androidSavedMessagesView, setAndroidSavedMessagesView] = useState(false);", 1)

open(P, 'w', encoding='utf-8').write(s)
print('android shell rewired')
