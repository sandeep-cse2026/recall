import React, { useEffect, useRef } from 'react';
import { Pin, Copy, Trash2, Edit3, Download, RotateCcw, AlertOctagon } from 'lucide-react';

export interface ContextMenuPosition {
  x: number;
  y: number;
}

interface ContextMenuProps {
  position: ContextMenuPosition | null;
  onClose: () => void;
  note: {
    id: string;
    pinned: boolean;
    deleted: boolean;
  };
  onRename?: () => void;
  onPin: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
  onRestore?: () => void;
  onDeletePermanent?: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  position,
  onClose,
  note,
  onRename,
  onPin,
  onDuplicate,
  onExport,
  onDelete,
  onRestore,
  onDeletePermanent,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!position) return null;

  // Keep menu within viewport boundaries
  const adjustedX = Math.min(position.x, window.innerWidth - 180);
  const adjustedY = Math.min(position.y, window.innerHeight - 200);

  return (
    <div
      ref={menuRef}
      style={{ top: adjustedY, left: adjustedX }}
      className="fixed z-50 w-44 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-opacity animate-in fade-in duration-100"
    >
      {note.deleted ? (
        <>
          {onRestore && (
            <button
              onClick={() => {
                onRestore();
                onClose();
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center space-x-2 text-zinc-700 dark:text-zinc-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Note</span>
            </button>
          )}
          {onDeletePermanent && (
            <button
              onClick={() => {
                onDeletePermanent();
                onClose();
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center space-x-2"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Delete Permanently</span>
            </button>
          )}
        </>
      ) : (
        <>
          {onRename && (
            <button
              onClick={() => {
                onRename();
                onClose();
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center space-x-2"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Rename</span>
            </button>
          )}
          <button
            onClick={() => {
              onPin();
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center space-x-2"
          >
            <Pin className="w-3.5 h-3.5" />
            <span>{note.pinned ? 'Unpin Note' : 'Pin Note'}</span>
          </button>
          <button
            onClick={() => {
              onDuplicate();
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center space-x-2"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
          <button
            onClick={() => {
              onExport();
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center space-x-2"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export (.md)</span>
          </button>
          <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
          <button
            onClick={() => {
              onDelete();
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center space-x-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Move to Trash</span>
          </button>
        </>
      )}
    </div>
  );
};
