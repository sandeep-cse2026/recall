import React, { useLayoutEffect, useRef, useState } from 'react';
import { Note, SidebarFilter } from '../../types/note';
import { NoteListItem } from './NoteListItem';
import {
  Plus,
  Search,
  FileText,
  Pin,
  Trash2,
  Tag,
  Upload,
  X,
  PanelLeftClose,
} from 'lucide-react';
import { importMarkdownFiles } from '../../lib/exportImport';

interface SidebarProps {
  notes: Note[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filter: SidebarFilter;
  onFilterChange: (filter: SidebarFilter) => void;
  allTags: string[];
  onPin: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRenameNote: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onDeletePermanent: (id: string) => void;
  onEmptyTrash: () => void;
  onImportNotes: (imported: Partial<Note>[]) => void;
  onCloseMobileSidebar?: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
}

const FILTERS: { key: 'all' | 'pinned' | 'trash'; label: string; icon: React.ElementType }[] = [
  { key: 'all', label: 'All Notes', icon: FileText },
  { key: 'pinned', label: 'Pinned', icon: Pin },
  { key: 'trash', label: 'Trash', icon: Trash2 },
];

export const Sidebar: React.FC<SidebarProps> = ({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  searchQuery,
  onSearchChange,
  filter,
  onFilterChange,
  allTags,
  onPin,
  onDuplicate,
  onRenameNote,
  onDelete,
  onRestore,
  onDeletePermanent,
  onEmptyTrash,
  onImportNotes,
  onCloseMobileSidebar,
  onOpenSettings,
  onOpenShortcuts,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const imported = await importMarkdownFiles(e.target.files);
      if (imported.length > 0) {
        onImportNotes(imported);
      }
      e.target.value = '';
    }
  };

  const isTagFilter = typeof filter === 'object' && 'tag' in filter;
  const currentTagName = isTagFilter ? (filter as { tag: string }).tag : null;
  const activeFilterKey = typeof filter === 'string' ? filter : null;

  // Gliding hover/active highlight behind the filter nav, ported from SidebarNav.
  const [hoveredFilter, setHoveredFilter] = useState<string | null>(null);
  const [glideBox, setGlideBox] = useState<{ top: number; height: number } | null>(null);
  const filterNavRef = useRef<HTMLDivElement>(null);
  const filterRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useLayoutEffect(() => {
    const container = filterNavRef.current;
    const key = hoveredFilter ?? activeFilterKey;
    const target = key ? filterRefs.current[key] : null;
    if (!container || !target) {
      setGlideBox(null);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    setGlideBox({ top: targetRect.top - containerRect.top, height: targetRect.height });
  }, [hoveredFilter, activeFilterKey]);

  const counts = {
    all: notes.filter((n) => !n.deleted).length,
    pinned: notes.filter((n) => !n.deleted && n.pinned).length,
    trash: notes.filter((n) => n.deleted).length,
  };

  return (
    <aside className="h-full flex flex-col bg-canvas border-r border-line w-full select-none overflow-hidden">
      {/* Sidebar Header with Safe Area spacing */}
      <div
        className="p-4 pb-3 shrink-0"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="text-xl leading-none font-semibold tracking-tight text-ink flex items-center">
              <span className="mr-2 text-base text-ink">◒</span>
              <span>Notes</span>
            </span>
          </div>

          <div className="flex items-center space-x-1">
            {onCloseMobileSidebar && (
              <button
                onClick={onCloseMobileSidebar}
                className="lg:hidden p-2 -mr-1 text-ink-3 hover:text-ink hover:bg-hover rounded-md transition-colors cursor-pointer"
                title="Close Sidebar"
                aria-label="Close Sidebar"
              >
                <PanelLeftClose className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Search */}
        <label className="mb-3 flex h-9 items-center gap-2 rounded-control bg-inset px-3 shadow-hairline">
          <Search className="w-3.5 h-3.5 shrink-0 text-ink-3" />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-3 outline-none"
          />
          {searchQuery ? (
            <button
              onClick={() => onSearchChange('')}
              className="shrink-0 p-0.5 text-ink-3 hover:text-ink cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:flex shrink-0 items-center justify-center rounded-[5px] bg-surface px-1.5 py-0.5 text-[10px] font-mono text-ink-3 shadow-hairline">
              ⌘K
            </kbd>
          )}
        </label>

        {/* Create New Note Button with >=44px height */}
        <button
          onClick={() => {
            onCreateNote();
            if (onCloseMobileSidebar && window.innerWidth < 1024) {
              onCloseMobileSidebar();
            }
          }}
          className="w-full h-11 flex items-center justify-center gap-2 rounded-control bg-ink text-canvas text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] shadow-hairline cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {/* Navigation Filter Tabs — gliding highlight */}
      <div className="px-3 pb-3 border-b border-line shrink-0">
        <div
          ref={filterNavRef}
          onMouseLeave={() => setHoveredFilter(null)}
          className="relative flex flex-col gap-0.5"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 rounded-control bg-hover"
            style={{
              top: glideBox?.top ?? 0,
              height: glideBox?.height ?? 0,
              opacity: glideBox ? 1 : 0,
              transition:
                'top 220ms cubic-bezier(0.23,1,0.32,1), height 220ms cubic-bezier(0.23,1,0.32,1), opacity 150ms ease',
            }}
          />
          {FILTERS.map(({ key, label, icon: Icon }) => {
            const isActive = filter === key;
            return (
              <button
                key={key}
                ref={(el) => {
                  filterRefs.current[key] = el;
                }}
                onMouseEnter={() => setHoveredFilter(key)}
                onFocus={() => setHoveredFilter(key)}
                onBlur={() => setHoveredFilter(null)}
                onClick={() => onFilterChange(key)}
                className="relative z-10 w-full h-9 flex items-center justify-between px-3 rounded-control text-xs font-medium text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-ink' : 'text-ink-3'}`} />
                  <span className={isActive ? 'text-ink font-semibold' : 'text-ink-2'}>{label}</span>
                </div>
                <span className="text-[11px] text-ink-3 font-mono tabular-nums">{counts[key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tags Section */}
      {allTags.length > 0 && filter !== 'trash' && (
        <div className="px-3 py-2.5 border-b border-line shrink-0">
          <h3 className="px-1 text-[11px] font-semibold text-ink-3 uppercase tracking-widest mb-1.5">
            Tags
          </h3>
          <div className="flex flex-wrap gap-1.5 px-1 max-h-24 overflow-y-auto">
            {allTags.map((tag) => {
              const isSelected = currentTagName === tag;
              return (
                <button
                  key={tag}
                  onClick={() => onFilterChange(isSelected ? 'all' : { tag })}
                  className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-ink text-canvas font-semibold'
                      : 'bg-hover text-ink-2 hover:bg-hover-2'
                  }`}
                >
                  <Tag className="w-3 h-3 opacity-60" />
                  <span>#{tag}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Trash Empty Action Header */}
      {filter === 'trash' && notes.some((n) => n.deleted) && (
        <div className="p-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between text-xs text-amber-800 dark:text-amber-400 shrink-0">
          <span>Deleted notes</span>
          <button
            onClick={onEmptyTrash}
            className="font-semibold underline hover:text-amber-900 dark:hover:text-amber-300 cursor-pointer"
          >
            Empty Trash
          </button>
        </div>
      )}

      {/* Notes List Scroll Container */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {notes.length === 0 ? (
          <div className="py-12 text-center text-xs text-ink-3 space-y-2">
            <p className="font-medium text-ink-2">No notes yet</p>
            <p>Create your first note and start writing.</p>
            <button
              onClick={() => {
                onCreateNote();
                if (onCloseMobileSidebar && window.innerWidth < 1024) {
                  onCloseMobileSidebar();
                }
              }}
              className="mt-2 inline-flex items-center space-x-1.5 px-3 py-2 bg-surface shadow-hairline text-ink rounded-control font-medium hover:bg-hover transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Note</span>
            </button>
          </div>
        ) : filter === 'trash' && notes.length === 0 ? (
          <div className="py-12 text-center text-xs text-ink-3">
            Trash is empty
          </div>
        ) : (
          notes.map((note) => (
            <NoteListItem
              key={note.id}
              note={note}
              isActive={note.id === activeNoteId}
              onSelect={() => {
                onSelectNote(note.id);
                if (onCloseMobileSidebar && window.innerWidth < 1024) {
                  onCloseMobileSidebar();
                }
              }}
              onPin={onPin}
              onDuplicate={onDuplicate}
              onRename={onRenameNote}
              onDelete={onDelete}
              onRestore={onRestore}
              onDeletePermanent={onDeletePermanent}
            />
          ))
        )}
      </div>

      {/* Sidebar Footer with Safe Area spacing */}
      <div
        className="p-3 border-t border-line flex items-center justify-between text-xs text-ink-3 shrink-0"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          multiple
          accept=".md,.markdown,.txt"
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-control hover:bg-hover text-ink-3 hover:text-ink transition-colors cursor-pointer"
          title="Import Markdown files"
        >
          <Upload className="w-4 h-4" />
          <span>Import</span>
        </button>

        <div className="flex items-center space-x-1">
          <button
            onClick={onOpenShortcuts}
            className="px-2 py-1.5 rounded-control hover:bg-hover text-ink-3 hover:text-ink font-mono text-xs cursor-pointer"
            title="Keyboard shortcuts (⌘/)"
          >
            ⌘/
          </button>
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-control hover:bg-hover text-ink-3 hover:text-ink transition-colors cursor-pointer"
            title="Settings"
            aria-label="Settings"
          >
            ⚙
          </button>
        </div>
      </div>
    </aside>
  );
};
