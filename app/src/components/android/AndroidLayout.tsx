import { useEffect, useMemo, useState } from 'react';
import {
    ArrowLeft, ArrowRightLeft, Copy, Download, FileQuestion, FileText, Film, Folder,
    FolderInput, FolderPlus, HardDrive, Image as ImageIcon, Info, Layers, Music, Palette,
    Pencil, RefreshCw, Search, Share2, ShieldCheck, Star, Pin, Trash2, UploadCloud,
    Check, Clock3, Database, FileWarning, Copy as CopyIcon, Settings2, Home as HomeIcon, Globe,
} from 'lucide-react';
import type { DriveStats, SmartView, TelegramFile, TelegramFolder, TrashStats } from '../../types';
import { formatBytes } from '../../utils';

/**
 * Android-only presentation layer.
 *
 * The desktop layout (sidebar, dense toolbars, hover menus) does not fit a
 * phone: it overlaps, crowds and needs hover targets. These components keep
 * exactly the same actions but lay them out for touch: one column flow, 3
 * cards per row, 44px+ targets, a bottom navigation bar and a bottom sheet
 * instead of a right-click menu.
 *
 * Nothing here is imported by the desktop tree except through
 * `isAndroidPlatform`, so exe/mac builds are unaffected.
 */

export type AndroidTab = 'home' | 'drive' | 'vault' | 'settings';

const TAB_ITEMS: { tab: AndroidTab; label: string; icon: typeof HomeIcon }[] = [
    { tab: 'home', label: 'Home', icon: HomeIcon },
    { tab: 'drive', label: 'Drive', icon: Layers },
    { tab: 'vault', label: 'Vault', icon: ShieldCheck },
    { tab: 'settings', label: 'Settings', icon: Settings2 },
];

/** Safe-area aware shell: search + sync on top, tabs at the bottom. */
export function AndroidShell({
    tab, onTabChange, searchTerm, onSearchChange, onSearchSubmit, searchHint,
    onSync, isSyncing, children,
}: {
    tab: AndroidTab;
    onTabChange: (tab: AndroidTab) => void;
    searchTerm: string;
    onSearchChange: (value: string) => void;
    onSearchSubmit?: () => void;
    searchHint: string;
    onSync: () => void;
    isSyncing: boolean;
    children: React.ReactNode;
}) {
    return (
        <div data-testid="android-shell" className="flex h-full min-h-0 w-full flex-col bg-app-canvas">
            <header
                className="shrink-0 border-b border-app-border-subtle bg-app-surface/95 px-3 pb-2 backdrop-blur"
                style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0.5rem))' }}
            >
                <div className="flex min-h-11 items-center gap-2">
                    <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-app-border bg-app-surface-sunken/60 px-3">
                        <Search className="h-4 w-4 shrink-0 text-app-text-tertiary" />
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => onSearchChange(event.target.value)}
                            onKeyDown={(event) => { if (event.key === 'Enter') onSearchSubmit?.(); }}
                            placeholder={searchHint}
                            aria-label={searchHint}
                            className="min-w-0 flex-1 bg-transparent text-sm text-app-text outline-none placeholder:text-app-text-tertiary"
                        />
                    </label>
                    <button
                        type="button"
                        onClick={onSync}
                        disabled={isSyncing}
                        aria-label="Sync"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-app-border bg-app-surface text-app-accent disabled:opacity-50"
                    >
                        <RefreshCw className={`h-5 w-5 ${isSyncing ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>

            <nav
                className="shrink-0 border-t border-app-border-subtle bg-app-surface"
                style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom, 0.25rem))' }}
                aria-label="Main"
            >
                <div className="flex">
                    {TAB_ITEMS.map(({ tab: value, label, icon: Icon }) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => onTabChange(value)}
                            aria-current={tab === value ? 'page' : undefined}
                            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium ${tab === value ? 'text-app-accent' : 'text-app-text-secondary'}`}
                        >
                            <Icon className="h-5 w-5" />
                            {label}
                        </button>
                    ))}
                </div>
            </nav>
        </div>
    );
}

interface HomeTiles {
    driveStats?: DriveStats;
    trashStats?: TrashStats;
    sharedCount: number;
    folderCount: number;
}

const typeCards = (stats: DriveStats | undefined) => [
    { key: 'image' as const, label: 'Images', icon: ImageIcon, color: 'text-violet-300', count: stats?.global.image_count ?? 0, size: stats?.global.image_size ?? 0 },
    { key: 'video' as const, label: 'Videos', icon: Film, color: 'text-rose-300', count: stats?.global.video_count ?? 0, size: stats?.global.video_size ?? 0 },
    { key: 'audio' as const, label: 'Audio', icon: Music, color: 'text-amber-300', count: stats?.global.music_count ?? 0, size: stats?.global.music_size ?? 0 },
    { key: 'document' as const, label: 'Docs', icon: FileText, color: 'text-sky-300', count: stats?.global.document_count ?? 0, size: stats?.global.document_size ?? 0 },
    { key: 'other' as const, label: 'Others', icon: FileQuestion, color: 'text-slate-300', count: (stats?.global.app_count ?? 0) + (stats?.global.exe_count ?? 0) + (stats?.global.other_count ?? 0), size: (stats?.global.app_size ?? 0) + (stats?.global.exe_size ?? 0) + (stats?.global.other_size ?? 0) },
];

const smartCards: { view: SmartView; label: string; icon: typeof HomeIcon; color: string }[] = [
    { view: 'recents', label: 'Recents', icon: Clock3, color: 'text-blue-300' },
    { view: 'favorites', label: 'Favourites', icon: Star, color: 'text-amber-300' },
    { view: 'pinned', label: 'Pinned', icon: Pin, color: 'text-orange-300' },
    { view: 'offline', label: 'Offline', icon: Database, color: 'text-teal-300' },
    { view: 'large', label: 'Large', icon: FileWarning, color: 'text-rose-300' },
    { view: 'old', label: 'Old', icon: Clock3, color: 'text-purple-300' },
    { view: 'duplicates', label: 'Duplicates', icon: CopyIcon, color: 'text-emerald-300' },
];

/** Home tab: storage summary, 3-per-row tiles, trash and shared at the bottom. No folders. */
export function AndroidHomePage({
    driveStats, trashStats, sharedCount, folderCount,
    onFileTypeClick, onSmartViewClick, onTrashClick, onStorageStatsClick, onSharedClick, onUploadFile, onUploadFolder,
}: HomeTiles & {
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
        <div className="space-y-4 p-3 pb-6">
            <button
                type="button"
                onClick={onStorageStatsClick}
                className="flex w-full items-center gap-3 rounded-2xl border border-app-border bg-gradient-to-br from-app-accent/15 via-app-surface to-app-surface p-4 text-left"
            >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-app-accent/15 text-app-accent"><HardDrive className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-semibold text-app-text">{formatBytes(totalSize)}</span>
                    <span className="block truncate text-xs text-app-text-secondary">{totalFiles.toLocaleString()} files · {folderCount} folders</span>
                </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={onUploadFile} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-app-accent px-3 text-sm font-semibold text-app-accent-contrast">
                    <UploadCloud className="h-4 w-4" />Upload file
                </button>
                <button type="button" onClick={onUploadFolder} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-app-border bg-app-surface px-3 text-sm font-semibold text-app-text">
                    <FolderInput className="h-4 w-4" />Upload folder
                </button>
            </div>

            <section>
                <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-widest text-app-text-tertiary">By file type</h2>
                <div data-testid="android-type-grid" className="grid grid-cols-3 gap-2">
                    {cards.map(({ key, label, icon: Icon, color, count, size }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => onFileTypeClick(key)}
                            className="flex min-h-[88px] flex-col items-start justify-between rounded-xl border border-app-border bg-app-surface p-2.5 text-left"
                        >
                            <Icon className={`h-5 w-5 ${color}`} />
                            <span className="mt-1 w-full truncate text-[11px] font-semibold text-app-text">{label}</span>
                            <span className="w-full truncate text-[10px] text-app-text-secondary">{count} · {formatBytes(size)}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section>
                <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-widest text-app-text-tertiary">Quick access</h2>
                <div data-testid="android-quick-grid" className="grid grid-cols-3 gap-2">
                    {smartCards.map(({ view, label, icon: Icon, color }) => (
                        <button
                            key={view}
                            type="button"
                            onClick={() => onSmartViewClick(view)}
                            className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border border-app-border bg-app-surface p-2 text-center"
                        >
                            <Icon className={`h-5 w-5 ${color}`} />
                            <span className="truncate text-[11px] font-medium text-app-text">{label}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section data-testid="android-bottom-tiles" className="grid grid-cols-2 gap-2">
                <button type="button" onClick={onTrashClick} className="flex min-h-[76px] items-center gap-2.5 rounded-xl border border-red-500/25 bg-red-500/5 p-3 text-left">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400"><Trash2 className="h-4 w-4" /></span>
                    <span className="min-w-0">
                        <span className="block text-sm font-semibold text-app-text">Trash</span>
                        <span className="block truncate text-[10px] text-app-text-secondary">{(trashStats?.count ?? 0)} items</span>
                    </span>
                </button>
                <button type="button" onClick={onSharedClick} className="flex min-h-[76px] items-center gap-2.5 rounded-xl border border-app-border bg-app-surface p-3 text-left">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-app-accent/10 text-app-accent"><Globe className="h-4 w-4" /></span>
                    <span className="min-w-0">
                        <span className="block text-sm font-semibold text-app-text">Shared</span>
                        <span className="block truncate text-[10px] text-app-text-secondary">{sharedCount} folders</span>
                    </span>
                </button>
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

/** Drive tab: folders 3-per-row with a long-press sheet, then the file list. */
export function AndroidDrivePage({
    folders, filesNode, breadcrumb, totals, onCreateFolder, onUploadFile, onUploadFolder, actions, trashActive, onNavigate,
}: {
    folders: TelegramFolder[];
    filesNode: React.ReactNode;
    breadcrumb: { id: number | null; name: string }[];
    totals: (folder: TelegramFolder) => { files: number; size: number };
    onCreateFolder: () => void;
    onUploadFile: () => void;
    onUploadFolder: () => void;
    actions: AndroidFolderActions;
    trashActive: boolean;
    /** Breadcrumb taps and the back arrow: null goes to the drive root. */
    onNavigate: (folderId: number | null) => void;
}) {
    const [sheetFolder, setSheetFolder] = useState<TelegramFolder | null>(null);
    const [selected, setSelected] = useState<number | null>(null);
    const longPress = useLongPress((folder: TelegramFolder) => { setSelected(folder.id); setSheetFolder(folder); });

    useEffect(() => { setSelected(null); setSheetFolder(null); }, [breadcrumb.length]);

    return (
        <div className="flex min-h-0 flex-col">
            <div className="sticky top-0 z-10 space-y-2 border-b border-app-border-subtle bg-app-canvas/95 px-3 py-2 backdrop-blur">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onNavigate(breadcrumb.length > 1 ? breadcrumb[breadcrumb.length - 2].id : null)}
                        disabled={breadcrumb.length <= 1}
                        aria-label="Up one folder"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-app-border bg-app-surface text-app-text disabled:opacity-40"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-xs text-app-text-secondary">
                        {breadcrumb.map((crumb, index) => (
                            <span key={`${crumb.id ?? 'root'}-${index}`} className="flex min-w-0 items-center gap-1">
                                {index > 0 && <span aria-hidden="true" className="text-app-text-tertiary">›</span>}
                                <button
                                    type="button"
                                    onClick={() => onNavigate(crumb.id)}
                                    aria-current={index === breadcrumb.length - 1 ? 'location' : undefined}
                                    className={`max-w-[8rem] truncate rounded-full px-2 py-1 ${index === breadcrumb.length - 1 ? 'bg-app-selected font-semibold text-app-accent' : 'bg-app-surface text-app-text'}`}
                                >
                                    {crumb.name}
                                </button>
                            </span>
                        ))}
                    </nav>
                </div>
                <div className="grid grid-cols-3 gap-2">
                    <button type="button" onClick={onUploadFile} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-app-accent text-[11px] font-semibold text-app-accent-contrast">
                        <UploadCloud className="h-4 w-4" />File
                    </button>
                    <button type="button" onClick={onUploadFolder} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-app-border bg-app-surface text-[11px] font-semibold text-app-text">
                        <FolderInput className="h-4 w-4" />Folder
                    </button>
                    <button type="button" onClick={onCreateFolder} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-app-border bg-app-surface text-[11px] font-semibold text-app-text">
                        <FolderPlus className="h-4 w-4" />New
                    </button>
                </div>
            </div>

            {folders.length > 0 && (
                <section className="px-3 pt-3">
                    <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-app-text-tertiary">Folders</h2>
                    <div data-testid="android-folder-grid" className="grid grid-cols-3 gap-2">
                        {folders.map((folder) => {
                            const totalsFor = totals(folder);
                            const accent = folder.color;
                            return (
                                <button
                                    key={folder.id}
                                    type="button"
                                    onClick={() => setSelected(current => current === folder.id ? null : folder.id)}
                                    onDoubleClick={() => actions.onOpen(folder)}
                                    {...longPress.bind(folder)}
                                    className={`flex min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center ${selected === folder.id ? 'border-app-accent bg-app-selected' : 'border-app-border bg-app-surface'}`}
                                >
                                    <Folder className="h-7 w-7" style={accent ? { color: accent } : undefined} />
                                    <span className="w-full truncate text-[11px] font-semibold text-app-text">{folder.name}</span>
                                    <span className="w-full truncate text-[9.5px] text-app-text-secondary">{totalsFor.files} · {formatBytes(totalsFor.size)}</span>
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {selected !== null ? (
                            <>
                                <AndroidChip icon={Folder} label="Open" tone="accent" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onOpen(folder); }} />
                                <AndroidChip icon={Download} label="Download" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onDownload(folder); }} />
                                <AndroidChip icon={ArrowRightLeft} label="Move" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onMove(folder); }} />
                                <AndroidChip icon={Copy} label="Copy" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onCopy(folder); }} />
                                <AndroidChip icon={Share2} label="Share" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onShare(folder); }} />
                                <AndroidChip icon={Pencil} label="Rename" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onRename(folder); }} />
                                <AndroidChip icon={Palette} label="Colour" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onColor(folder); }} />
                                <AndroidChip icon={Info} label="Info" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onProperties(folder); }} />
                                <AndroidChip icon={Trash2} label="Delete" tone="danger" onClick={() => { const folder = folders.find(item => item.id === selected); if (folder) actions.onDelete(folder); }} />
                            </>
                        ) : (
                            <p className="px-1 text-[11px] text-app-text-tertiary">Tap to select a folder, press and hold for its menu.</p>
                        )}
                    </div>
                </section>
            )}

            <div className={`min-h-0 ${trashActive ? '' : 'flex-1'}`}>{filesNode}</div>

            {sheetFolder && (
                <div className="fixed inset-0 z-[120] flex items-end bg-black/50" onClick={() => setSheetFolder(null)} role="dialog" aria-modal="true" aria-label={sheetFolder.name}>
                    <div
                        className="w-full rounded-t-2xl border-t border-app-border bg-app-surface p-2 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))]"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-app-border" />
                        <p className="truncate px-3 pb-2 text-xs font-semibold uppercase tracking-widest text-app-text-tertiary">{sheetFolder.name}</p>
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
                                className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium ${danger ? 'text-red-400' : 'text-app-text'}`}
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

function AndroidChip({ icon: Icon, label, onClick, tone }: { icon: typeof Folder; label: string; onClick: () => void; tone?: 'accent' | 'danger' }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold ${tone === 'danger' ? 'border-red-500/30 text-red-400' : tone === 'accent' ? 'border-app-accent/40 bg-app-selected text-app-accent' : 'border-app-border bg-app-surface text-app-text'}`}
        >
            <Icon className="h-3.5 w-3.5" />
            {label}
        </button>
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
                    if (event.key === 'ArrowRight' && event.shiftKey) { event.preventDefault(); }
                },
            };
        },
    };
}

/** Small header used by the vault/settings tabs so they still feel like pages. */
export function AndroidPageHeader({ title, onBack }: { title: string; onBack?: () => void }) {
    return (
        <div className="flex min-h-12 items-center gap-2 border-b border-app-border-subtle px-3">
            {onBack && (
                <button type="button" onClick={onBack} aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-xl border border-app-border text-app-text">
                    <ArrowLeft className="h-4 w-4" />
                </button>
            )}
            <h1 className="truncate text-sm font-semibold text-app-text">{title}</h1>
            <Check className="ml-auto h-4 w-4 text-app-accent" aria-hidden="true" />
        </div>
    );
}

export type { TelegramFile, TelegramFolder };
