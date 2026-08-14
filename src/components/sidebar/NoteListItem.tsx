import React, { useState, useRef, useEffect } from 'react';
import { Note } from '../../types/note';
import { MoreHorizontal, Pin } from 'lucide-react';
import { getNoteSnippet } from '../../lib/markdown';
import { ContextMenu, ContextMenuPosition } from '../ui/ContextMenu';
import { BottomSheet } from '../ui/BottomSheet';
import { exportNoteAsMarkdown, exportNoteAsHTML } from '../../lib/exportImport';

interface NoteListItemProps {
  note: Note;
  isActive: boolean;
  onSelect: () => void;
  onPin: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onRestore?: (id: string) => void;
  onDeletePermanent?: (id: string) => void;
}

export const NoteListItem: React.FC<NoteListItemProps> = ({
  note,
  isActive,
  onSelect,
  onPin,
  onDuplicate,
  onRename,
  onDelete,
  onRestore,
  onDeletePermanent,
}) => {
  const [contextMenuPos, setContextMenuPos] = useState<ContextMenuPosition | null>(null);
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(note.title || 'Untitled Note');
  const inputRef = useRef<HTMLInputElement>(null);
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setTitleDraft(note.title || 'Untitled Note');
  }, [note.title]);

  useEffect(() => {
    if (isRenaming && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isRenaming]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (window.innerWidth < 640) {
      setIsBottomSheetOpen(true);
    } else {
      setContextMenuPos({ x: e.clientX, y: e.clientY });
    }
  };

  const handleThreeDotsClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.innerWidth < 640) {
      setIsBottomSheetOpen(true);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      setContextMenuPos({ x: rect.left, y: rect.bottom + 4 });
    }
  };

  // Long press for mobile touch
  const handleTouchStart = () => {
    touchTimerRef.current = setTimeout(() => {
      setIsBottomSheetOpen(true);
    }, 500);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
  };

  const handleSaveRename = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== note.title) {
      onRename(note.id, trimmed);
    } else {
      setTitleDraft(note.title || 'Untitled Note');
    }
    setIsRenaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveRename();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setTitleDraft(note.title || 'Untitled Note');
      setIsRenaming(false);
    }
  };

  return (
    <>
      <div
        onClick={() => {
          if (!isRenaming) onSelect();
        }}
        onContextMenu={handleContextMenu}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchEnd}
        className={`group relative px-3 py-2.5 rounded-lg cursor-pointer transition-colors duration-150 min-h-[48px] flex flex-col justify-center ${
          isActive
            ? 'bg-[#e7e5e4] dark:bg-[#262626] shadow-2xs'
            : 'hover:bg-[#e7e5e4]/60 dark:hover:bg-[#262626]/50'
        }`}
      >
        <div className="flex items-center justify-between space-x-1.5">
          <div className="flex items-center space-x-1.5 min-w-0 pr-1 flex-1">
            {isRenaming ? (
              <input
                ref={inputRef}
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={handleSaveRename}
                onKeyDown={handleKeyDown}
                onClick={(e) => e.stopPropagation()}
                className="w-full text-xs font-semibold py-1 px-2 bg-white dark:bg-[#1c1917] border border-[#a8a29e] dark:border-[#52525b] rounded text-[#1c1917] dark:text-[#fafaf9] focus:outline-none focus:ring-1 focus:ring-[#1c1917] dark:focus:ring-[#fafaf9]"
              />
            ) : (
              <h3
                className={`text-sm font-medium truncate leading-tight ${
                  isActive
                    ? 'text-[#1c1917] dark:text-[#fafaf9] font-semibold'
                    : 'text-[#1c1917] dark:text-[#d6d3d1]'
                }`}
                title={note.title || 'Untitled Note'}
              >
                {note.title || 'Untitled Note'}
              </h3>
            )}
            {!isRenaming && note.pinned && (
              <span title="Pinned">
                <Pin className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
              </span>
            )}
          </div>

          {!isRenaming && (
            <button
              onClick={handleThreeDotsClick}
              className="p-1.5 -mr-1 text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#d6d3d1]/50 dark:hover:bg-[#333] rounded-md transition-all sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 shrink-0 flex items-center justify-center"
              title="More options"
              aria-label="Note options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>

        <p className="text-[11px] text-[#78716c] dark:text-[#a8a29e] truncate mt-1 leading-normal">
          {getNoteSnippet(note.content, 45) || 'Empty note'}
        </p>

        {/* Tags indicator */}
        {note.tags && note.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {note.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="inline-block px-1.5 py-0.5 text-[10px] font-medium rounded bg-[#d6d3d1]/60 dark:bg-[#333] text-[#44403c] dark:text-[#d6d3d1]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Context Menu */}
      <ContextMenu
        position={contextMenuPos}
        onClose={() => setContextMenuPos(null)}
        note={{ id: note.id, pinned: note.pinned, deleted: note.deleted }}
        onRename={() => setIsRenaming(true)}
        onPin={() => onPin(note.id)}
        onDuplicate={() => onDuplicate(note.id)}
        onExport={() => exportNoteAsMarkdown(note)}
        onDelete={() => onDelete(note.id)}
        onRestore={onRestore ? () => onRestore(note.id) : undefined}
        onDeletePermanent={onDeletePermanent ? () => onDeletePermanent(note.id) : undefined}
      />

      {/* Mobile Touch Bottom Sheet */}
      <BottomSheet
        isOpen={isBottomSheetOpen}
        onClose={() => setIsBottomSheetOpen(false)}
        note={{ id: note.id, title: note.title, pinned: note.pinned, deleted: note.deleted }}
        onRename={() => setIsRenaming(true)}
        onPin={() => onPin(note.id)}
        onDuplicate={() => onDuplicate(note.id)}
        onExportMd={() => exportNoteAsMarkdown(note)}
        onExportHtml={() => {
          const rendered = document.querySelector('.markdown-body')?.innerHTML || '';
          exportNoteAsHTML(note, rendered);
        }}
        onDelete={() => onDelete(note.id)}
        onRestore={onRestore ? () => onRestore(note.id) : undefined}
        onDeletePermanent={onDeletePermanent ? () => onDeletePermanent(note.id) : undefined}
      />
    </>
  );
};
