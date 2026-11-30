import { useEffect, useMemo, useState } from 'react';
import {
    ArrowLeft, ArrowRightLeft, Clock3, Copy, Database, Download, FileQuestion, FileText,
    FileWarning, Film, Folder, FolderInput, FolderPlus, Globe, HardDrive, Home as HomeIcon,
    Image as ImageIcon, Info, Layers, Music, Pencil, Pin, Palette, RefreshCw, Search,
    Settings2, Share2, ShieldCheck, Star, Trash2, UploadCloud, LogOut, Server,
} from 'lucide-react';
import type { DriveStats, SmartView, TelegramFolder, TrashStats } from '../../types';
import { formatBytes } from '../../utils';

/**
 * Android presentation layer.
 *
 * Touch-first, colourful layout for phones: safe-area aware header, three cards
 * per row, gradient tiles and a bottom sheet instead of a right-click menu.
 * Desktop keeps the sidebar tree, so nothing here is reachable from exe/mac.
 */

export type AndroidTab = 'home' | 'drive' | 'vault' | 'settings';

const TABS: { tab: AndroidTab; label: string; icon: typeof HomeIcon }[] = [
    { tab: 'home', label: 'Home', icon: HomeIcon },
    { tab: 'drive', label: 'Drive', icon: Layers },
    { tab: 'vault', label: 'Vault', icon: ShieldCheck },
    { tab: 'settings', label: 'Settings', icon: Settings2 },
];

/** Card gradients keep every surface colourful without a theme dependency. */
const GRADIENTS = [
    'from-violet-500/85 to-fuchsia-500/70',
    'from-rose-500/85 to-orange-400/70',
    'from-amber-400/85 to-yellow-300/70',
    'from-sky-500/85 to-cyan-400/70',
    'from-emerald-500/85 to-teal-400/70',
    'from-indigo-500/85 to-blue-500/70',
];

export function AndroidShell({
    tab, onTabChange, children,
}: {
    tab: AndroidTab;
    onTabChange: (tab: AndroidTab) => void;
    children: React.ReactNode;
}) {
    return (
        <div
            className="flex h-[100dvh] min-h-0 w-full flex-col overflow-hidden bg-[radial-gradient(circle_at_15%_-10%,#3b1d68_0%,#150f26_45%,#0b0a14_100%)]"
            data-testid="android-shell"
            style={{ paddingTop: 'max(1.4rem, env(safe-area-inset-top, 1.4rem))' }}
        >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-1">{children}</div>
            <nav
                className="shrink-0 px-3 pb-2"
                style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0.5rem))' }}
                aria-label="Main"
            >
                <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/[0.07] px-1.5 py-1.5 backdrop-blur-xl">
                    {TABS.map(({ tab: value, label, icon: Icon }) => {
                        const active = tab === value;
                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => onTabChange(value)}
                                aria-current={active ? 'page' : undefined}
                                className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-semibold transition-colors ${active ? 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-900/40' : 'text-white/55'}`}
                            >
                                <Icon className="h-[18px] w-[18px]" />
                                {label}
                            </button>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}

function SearchBar({ value, onChange, onSubmit, hint }: { value: string; onChange: (v: string) => void; onSubmit?: () => void; hint: string }) {
    return (
        <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.08] px-3.5 backdrop-blur">
            <Search className="h-4 w-4 shrink-0 text-white/45" />
            <input
                type="search"
                value={value}
                onChange={event => onChange(event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter') onSubmit?.(); }}
                placeholder={hint}
                aria-label={hint}
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40"
            />
        </label>
    );
}

const typeCards = (stats: DriveStats | undefined) => [
    { key: 'image' as const, label: 'Images', icon: ImageIcon, count: stats?.global.image_count ?? 0 },
    { key: 'video' as const, label: 'Videos', icon: Film, count: stats?.global.video_count ?? 0 },
    { key: 'audio' as const, label: 'Audio', icon: Music, count: stats?.global.music_count ?? 0 },
    { key: 'document' as const, label: 'Docs', icon: FileText, count: stats?.global.document_count ?? 0 },
    { key: 'other' as const, label: 'Others', icon: FileQuestion, count: (stats?.global.app_count ?? 0) + (stats?.global.exe_count ?? 0) + (stats?.global.other_count ?? 0) },
    { key: 'archive' as const, label: 'Archives', icon: Database, count: 0 },
];

const smartCards: { view: SmartView; label: string; icon: typeof HomeIcon; tint: string }[] = [
    { view: 'recents', label: 'Recents', icon: Clock3, tint: 'text-sky-300' },
    { view: 'favorites', label: 'Favourites', icon: Star, tint: 'text-amber-300' },
    { view: 'pinned', label: 'Pinned', icon: Pin, tint: 'text-orange-300' },
    { view: 'offline', label: 'Offline', icon: Database, tint: 'text-teal-300' },
    { view: 'large', label: 'Large', icon: FileWarning, tint: 'text-rose-300' },
    { view: 'old', label: 'Old', icon: Clock3, tint: 'text-violet-300' },
    { view: 'duplicates', label: 'Duplicates', icon: Copy, tint: 'text-emerald-300' },
];

export function AndroidHomePage({
    driveStats, trashStats, sharedCount, folderCount, userName,
    searchTerm, onSearchChange, onSearchSubmit, searchHint,
    onSync, isSyncing,
    onFileTypeClick, onSmartViewClick, onTrashClick, onStorageStatsClick, onSharedClick,
    onUploadFile, onUploadFolder,
}: {
    driveStats?: DriveStats;
    trashStats?: TrashStats;
    sharedCount: number;
    folderCount: number;
    userName?: string;
    searchTerm: string;
    onSearchChange: (value: string) => void;
    onSearchSubmit?: () => void;
    searchHint: string;
    onSync: () => void;
    isSyncing: boolean;
    onFileTypeClick: (type: 'all' | 'image' | 'video' | 'audio' | 'document' | 'archive' | 'other') => void;
    onSmartViewClick: (view: SmartView) => void;
    onTrashClick: () => void;
    onStorageStatsClick: () => void;
    onSharedClick: () => void;
    onUploadFile: () => void;
    onUploadFolder: () => void;
}) {
    const totalSize = driveStats?.global.total_size ?? 0;
    const totalFiles = driveStats?.global.total_files ?? 0;
    const cards = useMemo(() => typeCards(driveStats), [driveStats]);

    return (
        <div className="space-y-5 px-4 pb-6">
            <header className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-bold text-white shadow-lg shadow-fuchsia-900/30">
                    {(userName ?? 'TD').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/45">Welcome back</p>
                    <p className="truncate text-base font-semibold text-white">{userName ?? 'Telegram Drive'}</p>
                </div>
                <button
                    type="button"
                    onClick={onSync}
                    disabled={isSyncing}
                    aria-label="Sync"
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.08] text-white/80 disabled:opacity-50"
                >
                    <RefreshCw className={`h-[18px] w-[18px] ${isSyncing ? 'animate-spin' : ''}`} />
                </button>
            </header>

            <SearchBar value={searchTerm} onChange={onSearchChange} onSubmit={onSearchSubmit} hint={searchHint} />

            <button
                type="button"
                onClick={onStorageStatsClick}
                className="relative w-full overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-rose-500 p-5 text-left shadow-xl shadow-fuchsia-900/30"
            >
                <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/15" />
                <div className="absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-white/10" />
                <p className="relative text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">Storage used</p>
                <p className="relative mt-1 text-3xl font-bold text-white">{formatBytes(totalSize)}</p>
                <p className="relative mt-1 text-xs text-white/80">{totalFiles.toLocaleString()} files · {folderCount} folders</p>
                <div className="relative mt-3 flex gap-2">
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold text-white">Tap for details</span>
                </div>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={onUploadFile} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-bold text-violet-700 shadow-lg shadow-black/20">
                    <UploadCloud className="h-4 w-4" />Upload file
                </button>
                <button type="button" onClick={onUploadFolder} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] text-sm font-bold text-white">
                    <FolderInput className="h-4 w-4" />Upload folder
                </button>
            </div>

            <section>
                <h2 className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">Quick access</h2>
                <div className="flex flex-wrap gap-2" data-testid="android-quick-grid">
                    {smartCards.map(({ view, label, icon: Icon, tint }) => (
                        <button
                            key={view}
                            type="button"
                            onClick={() => onSmartViewClick(view)}
                            className="flex min-h-10 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 text-[11.5px] font-semibold text-white/85"
                        >
                            <Icon className={`h-3.5 w-3.5 ${tint}`} />{label}
                        </button>
                    ))}
                    <button type="button" onClick={onTrashClick} className="flex min-h-10 items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 text-[11.5px] font-semibold text-rose-200">
                        <Trash2 className="h-3.5 w-3.5" />Trash {trashStats?.count ? `· ${trashStats.count}` : ''}
                    </button>
                    <button type="button" onClick={onSharedClick} className="flex min-h-10 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 text-[11.5px] font-semibold text-emerald-200">
                        <Globe className="h-3.5 w-3.5" />Shared {sharedCount ? `· ${sharedCount}` : ''}
                    </button>
                </div>
            </section>

            <section>
                <h2 className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">Categories</h2>
                <div className="grid grid-cols-3 gap-2.5" data-testid="android-type-grid">
                    {cards.map(({ key, label, icon: Icon, count }, index) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => onFileTypeClick(key)}
                            className={`flex min-h-[92px] flex-col justify-between rounded-2xl bg-gradient-to-br ${GRADIENTS[index % GRADIENTS.length]} p-3 text-left shadow-lg shadow-black/25`}
                        >
                            <Icon className="h-5 w-5 text-white drop-shadow" />
                            <span className="mt-2 text-[11.5px] font-bold text-white drop-shadow">{label}</span>
                            <span className="text-[10px] font-medium text-white/80">{count} items</span>
                        </button>
                    ))}
                </div>
            </section>
        </div>
    );
}

export interface AndroidFolderActions {
    onOpen: (folder: TelegramFolder) => void;
    onDownload: (folder: TelegramFolder) => void;
    onMove: (folder: TelegramFolder) => void;
    onCopy: (folder: TelegramFolder) => void;
    onRename: (folder: TelegramFolder) => void;
    onColor: (folder: TelegramFolder) => void;
    onShare: (folder: TelegramFolder) => void;
    onProperties: (folder: TelegramFolder) => void;
    onDelete: (folder: TelegramFolder) => void;
}

/** Drive: folder cards only at the root, files appear once a folder is opened. */
export function AndroidDrivePage({
    folders, filesNode, breadcrumb, totals, onCreateFolder, onUploadFile, onUploadFolder,
    actions, onNavigate, showFiles, savedMessagesCount, onOpenSavedMessages,
}: {
    folders: TelegramFolder[];
    filesNode: React.ReactNode;
    breadcrumb: { id: number | null; name: string }[];
    totals: (folder: TelegramFolder) => { files: number; size: number };
    onCreateFolder: () => void;
    onUploadFile: () => void;
    onUploadFolder: () => void;
    actions: AndroidFolderActions;
    onNavigate: (folderId: number | null) => void;
    /** Files are listed only inside a folder or the Saved Messages view. */
    showFiles: boolean;
    savedMessagesCount: number;
    onOpenSavedMessages: () => void;
}) {
    const [sheetFolder, setSheetFolder] = useState<TelegramFolder | null>(null);
    const [selected, setSelected] = useState<number | null>(null);
    const longPress = useLongPress((folder: TelegramFolder) => { setSelected(folder.id); setSheetFolder(folder); });

    useEffect(() => { setSelected(null); setSheetFolder(null); }, [breadcrumb.length, showFiles]);

    return (
        <div className="flex min-h-0 flex-col">
            <div className="space-y-2.5 px-4 pb-3">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onNavigate(breadcrumb.length > 1 ? breadcrumb[breadcrumb.length - 2].id : null)}
                        disabled={breadcrumb.length <= 1 && !showFiles}
                        aria-label="Up one folder"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.08] text-white disabled:opacity-30"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-xs">
                        {breadcrumb.map((crumb, index) => (
                            <span key={`${crumb.id ?? 'root'}-${index}`} className="flex shrink-0 items-center gap-1">
                                {index > 0 && <span className="text-white/30">›</span>}
                                <button
                                    type="button"
                                    onClick={() => onNavigate(crumb.id)}
                                    aria-current={index === breadcrumb.length - 1 ? 'location' : undefined}
                                    className={`max-w-[8.5rem] truncate rounded-full px-2.5 py-1.5 font-semibold ${index === breadcrumb.length - 1 ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white' : 'bg-white/[0.08] text-white/70'}`}
                                >
                                    {crumb.name}
                                </button>
                            </span>
                        ))}
                    </nav>
                </div>
                <div className="grid grid-cols-3 gap-2">
                    <button type="button" onClick={onUploadFile} className="flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-white text-[11px] font-bold text-violet-700">
                        <UploadCloud className="h-4 w-4" />File
                    </button>
                    <button type="button" onClick={onUploadFolder} className="flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.08] text-[11px] font-bold text-white">
                        <FolderInput className="h-4 w-4" />Folder
                    </button>
                    <button type="button" onClick={onCreateFolder} className="flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.08] text-[11px] font-bold text-white">
                        <FolderPlus className="h-4 w-4" />New
                    </button>
                </div>
            </div>

            {!showFiles && (
                <section className="px-4 pb-3">
                    <div className="grid grid-cols-3 gap-2.5" data-testid="android-folder-grid">
                        <button
                            type="button"
                            onClick={onOpenSavedMessages}
                            className="flex min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-br from-sky-500/85 to-cyan-400/70 p-2 text-center shadow-lg shadow-black/25"
                        >
                            <Server className="h-7 w-7 text-white drop-shadow" />
                            <span className="w-full truncate text-[11px] font-bold text-white">Saved Messages</span>
                            <span className="w-full truncate text-[9.5px] font-medium text-white/80">{savedMessagesCount} files</span>
                        </button>
                        {folders.map((folder, index) => {
                            const summary = totals(folder);
                            const gradient = GRADIENTS[(index + 2) % GRADIENTS.length];
                            return (
                                <button
                                    key={folder.id}
                                    type="button"
                                    onClick={() => setSelected(current => current === folder.id ? null : folder.id)}
                                    onDoubleClick={() => actions.onOpen(folder)}
                                    {...longPress.bind(folder)}
                                    className={`flex min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-br ${gradient} p-2 text-center shadow-lg shadow-black/25 ${selected === folder.id ? 'ring-2 ring-white' : ''}`}
                                >
                                    <Folder className="h-7 w-7 text-white drop-shadow" style={folder.color ? { color: folder.color } : undefined} />
                                    <span className="w-full truncate text-[11px] font-bold text-white">{folder.name}</span>
                                    <span className="w-full truncate text-[9.5px] font-medium text-white/80">{summary.files} · {formatBytes(summary.size)}</span>
                                </button>
                            );
                        })}
                    </div>

                    {selected !== null && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {[
                                { icon: Folder, label: 'Open', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onOpen(folder); }, tone: 'accent' },
                                { icon: Download, label: 'Download', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onDownload(folder); } },
                                { icon: ArrowRightLeft, label: 'Move', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onMove(folder); } },
                                { icon: Copy, label: 'Copy', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onCopy(folder); } },
                                { icon: Share2, label: 'Share', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onShare(folder); } },
                                { icon: Pencil, label: 'Rename', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onRename(folder); } },
                                { icon: Palette, label: 'Colour', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onColor(folder); } },
                                { icon: Info, label: 'Info', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onProperties(folder); } },
                                { icon: Trash2, label: 'Delete', run: () => { const folder = folders.find(item => item.id === selected); if (folder) actions.onDelete(folder); }, tone: 'danger' },
                            ].map(({ icon: Icon, label, run, tone }) => (
                                <button
                                    key={label}
                                    type="button"
                                    onClick={run}
                                    className={`flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold ${tone === 'danger' ? 'border border-rose-400/30 bg-rose-500/15 text-rose-200' : tone === 'accent' ? 'bg-white text-violet-700' : 'border border-white/12 bg-white/[0.08] text-white/85'}`}
                                >
                                    <Icon className="h-3.5 w-3.5" />{label}
                                </button>
                            ))}
                        </div>
                    )}
                    {selected === null && folders.length > 0 && (
                        <p className="mt-2 px-1 text-[11px] text-white/40">Tap to select · press and hold for the folder menu.</p>
                    )}
                    {selected === null && folders.length === 0 && (
                        <p className="mt-2 px-1 text-[11px] text-white/40">No folders yet. Create one or upload a folder here.</p>
                    )}
                </section>
            )}

            {showFiles && <div className="min-h-0 flex-1 px-1">{filesNode}</div>}

            {sheetFolder && (
                <div className="fixed inset-0 z-[120] flex items-end bg-black/60" onClick={() => setSheetFolder(null)} role="dialog" aria-modal="true" aria-label={sheetFolder.name}>
                    <div
                        className="w-full rounded-t-3xl border-t border-white/10 bg-[#171326] p-2 pb-[max(0.9rem,env(safe-area-inset-bottom,0.9rem))]"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20" />
                        <p className="truncate px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/40">{sheetFolder.name}</p>
                        {[
                            { icon: Folder, label: 'Open', run: () => actions.onOpen(sheetFolder) },
                            { icon: Download, label: 'Download folder', run: () => actions.onDownload(sheetFolder) },
                            { icon: ArrowRightLeft, label: 'Move folder', run: () => actions.onMove(sheetFolder) },
                            { icon: Copy, label: 'Copy folder', run: () => actions.onCopy(sheetFolder) },
                            { icon: Pencil, label: 'Rename', run: () => actions.onRename(sheetFolder) },
                            { icon: Palette, label: 'Change colour', run: () => actions.onColor(sheetFolder) },
                            { icon: Share2, label: 'Share folder', run: () => actions.onShare(sheetFolder) },
                            { icon: Info, label: 'Properties', run: () => actions.onProperties(sheetFolder) },
                            { icon: Trash2, label: 'Delete', run: () => actions.onDelete(sheetFolder), danger: true },
                        ].map(({ icon: Icon, label, run, danger }) => (
                            <button
                                key={label}
                                type="button"
                                onClick={() => { setSheetFolder(null); run(); }}
                                className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-sm font-semibold ${danger ? 'text-rose-300' : 'text-white/90'}`}
                            >
                                <Icon className="h-4 w-4 shrink-0" />
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

/** Android settings page: a plain list instead of the desktop modal. */
export function AndroidSettingsPage({
    onStorageStats, onSync, isSyncing, onBackupLayout, onRestoreLayout, onTrash, onVault, onSignOut, lastBackupLabel,
}: {
    onStorageStats: () => void;
    onSync: () => void;
    isSyncing: boolean;
    onBackupLayout: () => void;
    onRestoreLayout: () => void;
    onTrash: () => void;
    onVault: () => void;
    onSignOut: () => void;
    lastBackupLabel?: string;
}) {
    const rows = [
        { icon: HardDrive, label: 'Storage details', detail: 'Totals and per-type usage', run: onStorageStats },
        { icon: RefreshCw, label: isSyncing ? 'Syncing…' : 'Sync now', detail: 'Refresh folders and files', run: onSync },
        { icon: ShieldCheck, label: 'Vault', detail: 'Encrypted files', run: onVault },
        { icon: Trash2, label: 'Trash', detail: 'Deleted folders and files', run: onTrash },
        { icon: UploadCloud, label: 'Back up folder layout', detail: lastBackupLabel ?? 'Saved to your Saved Messages', run: onBackupLayout },
        { icon: Download, label: 'Restore folder layout', detail: 'Rebuild the tree on this device', run: onRestoreLayout },
    ];
    return (
        <div className="space-y-3 px-4 pb-6">
            <h1 className="px-1 pt-1 text-xl font-bold text-white">Settings</h1>
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06]">
                {rows.map(({ icon: Icon, label, detail, run }, index) => (
                    <button
                        key={label}
                        type="button"
                        onClick={run}
                        className={`flex w-full items-center gap-3 px-4 py-3.5 text-left ${index > 0 ? 'border-t border-white/[0.07]' : ''}`}
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/80 to-fuchsia-500/70 text-white">
                            <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-white">{label}</span>
                            <span className="block truncate text-[11px] text-white/45">{detail}</span>
                        </span>
                    </button>
                ))}
            </div>
            <button
                type="button"
                onClick={onSignOut}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 text-sm font-bold text-rose-200"
            >
                <LogOut className="h-4 w-4" />Sign out
            </button>
        </div>
    );
}

/** Long-press without blocking taps, scrolling or accessibility clicks. */
function useLongPress(onLongPress: (folder: TelegramFolder) => void) {
    return {
        bind: (folder: TelegramFolder) => {
            let timer: number | undefined;
            const clear = () => { if (timer !== undefined) { window.clearTimeout(timer); timer = undefined; } };
            return {
                onPointerDown: () => { clear(); timer = window.setTimeout(() => onLongPress(folder), 420); },
                onPointerUp: clear,
                onPointerLeave: clear,
                onPointerCancel: clear,
                onContextMenu: (event: React.MouseEvent) => { event.preventDefault(); onLongPress(folder); },
                onKeyDown: (event: React.KeyboardEvent) => {
                    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onLongPress(folder); }
                },
            };
        },
    };
}

export type AndroidHomeTileType = 'all' | 'image' | 'video' | 'audio' | 'document' | 'archive' | 'other';
