import React, { useRef } from 'react';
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

  return (
    <aside className="h-full flex flex-col bg-[#f5f5f4] dark:bg-[#1c1917] border-r border-[#e7e5e4] dark:border-[#262626] w-full select-none overflow-hidden">
      {/* Sidebar Header with Safe Area spacing */}
      <div
        className="p-4 pb-3 shrink-0"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="text-xl leading-none font-semibold tracking-tight text-[#1c1917] dark:text-[#fafaf9] flex items-center">
              <span className="mr-2 text-base text-[#1c1917] dark:text-[#fafaf9]">◒</span>
              <span>Notes</span>
            </span>
          </div>

          <div className="flex items-center space-x-1">
            {onCloseMobileSidebar && (
              <button
                onClick={onCloseMobileSidebar}
                className="lg:hidden p-2 -mr-1 text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#e7e5e4] dark:hover:bg-[#262626] rounded-md transition-colors"
                title="Close Sidebar"
                aria-label="Close Sidebar"
              >
                <PanelLeftClose className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Search */}
        <div className="relative mb-3">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#a8a29e]" />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-[#e7e5e4] dark:bg-[#262626] border-none rounded-lg py-2 pl-9 pr-10 text-sm text-[#1c1917] dark:text-[#fafaf9] placeholder-[#78716c] focus:outline-none focus:ring-1 focus:ring-[#d6d3d1] dark:focus:ring-[#44403c] transition-all"
          />
          {searchQuery ? (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9]"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <div className="hidden sm:block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] opacity-50 font-mono text-[#a8a29e] pointer-events-none">
              ⌘K
            </div>
          )}
        </div>

        {/* Create New Note Button with >=44px height */}
        <button
          onClick={() => {
            onCreateNote();
            if (onCloseMobileSidebar && window.innerWidth < 1024) {
              onCloseMobileSidebar();
            }
          }}
          className="w-full h-11 flex items-center justify-center gap-2 bg-white dark:bg-[#262626] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-lg text-sm font-medium text-[#1c1917] dark:text-[#fafaf9] hover:bg-[#fafaf9] dark:hover:bg-[#1f1f23] transition-colors shadow-xs cursor-pointer active:scale-98"
        >
          <Plus className="w-4 h-4 text-[#1c1917] dark:text-[#fafaf9]" />
          <span>New Note</span>
        </button>
      </div>

      {/* Navigation Filter Tabs */}
      <div className="px-3 pb-3 space-y-1 text-xs font-medium border-b border-[#e7e5e4] dark:border-[#262626] shrink-0">
        <button
          onClick={() => onFilterChange('all')}
          className={`w-full h-9 flex items-center justify-between px-3 rounded-lg transition-colors ${
            filter === 'all'
              ? 'bg-[#e7e5e4] dark:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] font-semibold shadow-2xs'
              : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-[#e7e5e4]/60 dark:hover:bg-[#262626]/60'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <FileText className="w-4 h-4 text-[#78716c]" />
            <span>All Notes</span>
          </div>
          <span className="text-[11px] text-[#a8a29e] font-mono">
            {notes.filter((n) => !n.deleted).length}
          </span>
        </button>

        <button
          onClick={() => onFilterChange('pinned')}
          className={`w-full h-9 flex items-center justify-between px-3 rounded-lg transition-colors ${
            filter === 'pinned'
              ? 'bg-[#e7e5e4] dark:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] font-semibold shadow-2xs'
              : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-[#e7e5e4]/60 dark:hover:bg-[#262626]/60'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <Pin className="w-4 h-4 text-[#78716c]" />
            <span>Pinned</span>
          </div>
          <span className="text-[11px] text-[#a8a29e] font-mono">
            {notes.filter((n) => !n.deleted && n.pinned).length}
          </span>
        </button>

        <button
          onClick={() => onFilterChange('trash')}
          className={`w-full h-9 flex items-center justify-between px-3 rounded-lg transition-colors ${
            filter === 'trash'
              ? 'bg-[#e7e5e4] dark:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] font-semibold shadow-2xs'
              : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-[#e7e5e4]/60 dark:hover:bg-[#262626]/60'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <Trash2 className="w-4 h-4 text-[#78716c]" />
            <span>Trash</span>
          </div>
          <span className="text-[11px] text-[#a8a29e] font-mono">
            {notes.filter((n) => n.deleted).length}
          </span>
        </button>
      </div>

      {/* Tags Section */}
      {allTags.length > 0 && filter !== 'trash' && (
        <div className="px-3 py-2.5 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0">
          <h3 className="px-1 text-[11px] font-bold text-[#a8a29e] dark:text-[#78716c] uppercase tracking-widest mb-1.5">
            Tags
          </h3>
          <div className="flex flex-wrap gap-1.5 px-1 max-h-24 overflow-y-auto">
            {allTags.map((tag) => {
              const isSelected = currentTagName === tag;
              return (
                <button
                  key={tag}
                  onClick={() =>
                    onFilterChange(isSelected ? 'all' : { tag })
                  }
                  className={`inline-flex items-center space-x-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] font-semibold shadow-2xs'
                      : 'bg-[#e7e5e4] dark:bg-[#262626] text-[#44403c] dark:text-[#d6d3d1] hover:bg-[#d6d3d1] dark:hover:bg-[#333]'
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
            className="font-semibold underline hover:text-amber-900 dark:hover:text-amber-300"
          >
            Empty Trash
          </button>
        </div>
      )}

      {/* Notes List Scroll Container */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {notes.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#a8a29e] space-y-2">
            <p className="font-medium text-[#78716c] dark:text-[#a8a29e]">No notes yet</p>
            <p>Create your first note and start writing.</p>
            <button
              onClick={() => {
                onCreateNote();
                if (onCloseMobileSidebar && window.innerWidth < 1024) {
                  onCloseMobileSidebar();
                }
              }}
              className="mt-2 inline-flex items-center space-x-1.5 px-3 py-2 bg-white border border-[#e7e5e4] dark:bg-[#262626] dark:border-[#3f3f46] text-[#1c1917] dark:text-[#fafaf9] rounded-lg font-medium hover:bg-[#fafaf9] transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>New Note</span>
            </button>
          </div>
        ) : filter === 'trash' && notes.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#a8a29e]">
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
        className="p-3 border-t border-[#e7e5e4] dark:border-[#262626] flex items-center justify-between text-xs text-[#78716c] dark:text-[#a8a29e] shrink-0"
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
          className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md hover:bg-[#e7e5e4] dark:hover:bg-[#262626] text-[#78716c] dark:text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] transition-colors"
          title="Import Markdown files"
        >
          <Upload className="w-4 h-4" />
          <span>Import</span>
        </button>

        <div className="flex items-center space-x-1">
          <button
            onClick={onOpenShortcuts}
            className="px-2 py-1.5 rounded-md hover:bg-[#e7e5e4] dark:hover:bg-[#262626] text-[#78716c] dark:text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] font-mono text-xs"
            title="Keyboard shortcuts (⌘/)"
          >
            ⌘/
          </button>
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-md hover:bg-[#e7e5e4] dark:hover:bg-[#262626] text-[#78716c] dark:text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] transition-colors"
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
