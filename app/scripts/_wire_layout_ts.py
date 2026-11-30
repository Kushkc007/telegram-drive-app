P = 'src/components/desktop/DesktopDashboard.tsx'
s = open(P, encoding='utf-8').read()

# 1) import the layout sync helpers
anchor = "import { formatBytes, isMediaFile"
assert anchor in s
imp = "import { scheduleLayoutBackup, autoRestoreFolderLayout } from '../../services/folderLayoutSync';\n"
if 'folderLayoutSync' not in s:
    idx = s.index(anchor)
    s = s[:idx] + imp + s[idx:]

# 2) back up the tree after a move is confirmed
old = """            await refreshFolders();
            setHomeSelectedIds([]);
            toast.success(targetFolderId === null ? `\u201c${folder.name}\u201d is now a top-level folder.` : `\u201c${folder.name}\u201d was moved.`);"""
assert old in s, 'move success anchor missing'
s = s.replace(
    old,
    """            await refreshFolders();
            setHomeSelectedIds([]);
            scheduleLayoutBackup();
            toast.success(targetFolderId === null ? `\u201c${folder.name}\u201d is now a top-level folder.` : `\u201c${folder.name}\u201d was moved.`);""",
    1,
)

# 3) restore the saved tree once per session when this device has no hierarchy
anchor2 = "    const folderAggregates = useMemo(() => {"
assert anchor2 in s
hook = """    // A new device has folder channels but no parent links: rebuild them from
    // the snapshot this account saved in its own Saved Messages.
    useEffect(() => {
        if (!folders.length) return;
        let cancelled = false;
        void autoRestoreFolderLayout().then(restored => {
            if (cancelled || !restored) return;
            void refreshFolders();
            void queryClient.invalidateQueries({ queryKey: ['folders'] });
            toast.success(`Restored the folder layout for ${restored} folders.`);
        });
        return () => { cancelled = true; };
    }, [folders.length, queryClient, refreshFolders]);

"""
idx2 = s.index(anchor2)
s = s[:idx2] + hook + s[idx2:]

open(P, 'w', encoding='utf-8').write(s)
print('dashboard wired to layout sync')
