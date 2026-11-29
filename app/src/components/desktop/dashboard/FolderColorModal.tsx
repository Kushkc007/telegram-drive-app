import { X, Check } from 'lucide-react';

const FOLDER_COLORS = [
    '#3B82F6', // Blue
    '#10B981', // Green
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#F59E0B', // Amber
    '#14B8A6', // Teal
    '#06B6D4', // Cyan
    '#EF4444', // Red
    '#F97316', // Orange
    '#6366F1', // Indigo
];

interface FolderColorModalProps {
    folder: { id: number; name: string; color?: string };
    onClose: () => void;
    onSelectColor: (color: string | null) => void;
}

export function FolderColorModal({ folder, onClose, onSelectColor }: FolderColorModalProps) {
    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-app-overlay p-4 backdrop-blur-sm" onClick={onClose}>
            <div className="quiet-raised w-80 overflow-hidden p-4 shadow-xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-app-border-subtle pb-3">
                    <h3 className="text-sm font-semibold text-app-text">Change Folder Color</h3>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-app-text-tertiary hover:text-app-text">
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <p className="my-2 truncate text-xs text-app-text-secondary">{folder.name}</p>
                <div className="grid grid-cols-5 gap-2.5 py-2">
                    {FOLDER_COLORS.map(c => (
                        <button
                            key={c}
                            type="button"
                            onClick={() => onSelectColor(c)}
                            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/20 transition-transform hover:scale-110 active:scale-95"
                            style={{ backgroundColor: c }}
                            aria-label={`Color ${c}`}
                        >
                            {folder.color?.toLowerCase() === c.toLowerCase() && (
                                <Check className="h-5 w-5 text-white drop-shadow" />
                            )}
                        </button>
                    ))}
                </div>
                <div className="mt-3 flex justify-between border-t border-app-border-subtle pt-3">
                    <button
                        type="button"
                        onClick={() => onSelectColor(null)}
                        className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-app-text-secondary hover:bg-app-hover hover:text-app-text"
                    >
                        Reset to default
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-lg bg-app-surface-raised px-3 py-1.5 text-xs font-medium text-app-text hover:bg-app-hover"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
