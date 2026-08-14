import React, { useState, useEffect, useRef } from 'react';
import { Note, ViewMode } from '../../types/note';
import {
  Search,
  Plus,
  Eye,
  Columns,
  Edit2,
  Pin,
  Copy,
  Trash2,
  Download,
  Archive,
  Moon,
  Settings as SettingsIcon,
  HelpCircle,
  FileText,
  Sparkles,
  GraduationCap,
  Network,
  Tag,
  ListTodo,
} from 'lucide-react';
import { exportNoteAsMarkdown, exportAllNotesAsZIP } from '../../lib/exportImport';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  notes: Note[];
  activeNote: Note | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onViewModeChange: (mode: ViewMode) => void;
  onPinNote: () => void;
  onDuplicateNote: () => void;
  onDeleteNote: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  onEmptyTrash: () => void;
  onOpenCopilot?: () => void;
  onOpenStudyMode?: () => void;
  onOpenMetadataModal?: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  notes,
  activeNote,
  onSelectNote,
  onCreateNote,
  onViewModeChange,
  onPinNote,
  onDuplicateNote,
  onDeleteNote,
  onToggleTheme,
  onOpenSettings,
  onOpenShortcuts,
  onOpenCopilot,
  onOpenStudyMode,
  onOpenMetadataModal,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Static action commands
  const actions = [
    {
      id: 'cmd-copilot',
      label: 'Open AI Copilot (Ask, Summarize & Diagrams)',
      icon: <Sparkles className="w-4 h-4 text-emerald-500" />,
      shortcut: 'AI',
      execute: () => {
        onOpenCopilot?.();
        onClose();
      },
    },
    ...(activeNote
      ? [
          {
            id: 'cmd-study-mode',
            label: 'Study Mode (AI Flashcards & Quiz)',
            icon: <GraduationCap className="w-4 h-4 text-indigo-500" />,
            shortcut: 'Study',
            execute: () => {
              onOpenStudyMode?.();
              onClose();
            },
          },
          {
            id: 'cmd-metadata',
            label: 'Smart Note Metadata (Auto Title & Tags)',
            icon: <Tag className="w-4 h-4 text-amber-500" />,
            shortcut: 'Tags',
            execute: () => {
              onOpenMetadataModal?.();
              onClose();
            },
          },
        ]
      : []),
    {
      id: 'cmd-new',
      label: 'New Note',
      icon: <Plus className="w-4 h-4" />,
      shortcut: '⌘N',
      execute: () => {
        onCreateNote();
        onClose();
      },
    },
    {
      id: 'cmd-editor',
      label: 'Switch to Editor Mode',
      icon: <Edit2 className="w-4 h-4" />,
      shortcut: '',
      execute: () => {
        onViewModeChange('editor');
        onClose();
      },
    },
    {
      id: 'cmd-split',
      label: 'Switch to Split View',
      icon: <Columns className="w-4 h-4" />,
      shortcut: '',
      execute: () => {
        onViewModeChange('split');
        onClose();
      },
    },
    {
      id: 'cmd-preview',
      label: 'Switch to Preview Mode',
      icon: <Eye className="w-4 h-4" />,
      shortcut: '⌘Shift+P',
      execute: () => {
        onViewModeChange('preview');
        onClose();
      },
    },
    {
      id: 'cmd-theme',
      label: 'Toggle Dark / Light Theme',
      icon: <Moon className="w-4 h-4" />,
      shortcut: '',
      execute: () => {
        onToggleTheme();
        onClose();
      },
    },
    ...(activeNote
      ? [
          {
            id: 'cmd-pin',
            label: activeNote.pinned ? 'Unpin Active Note' : 'Pin Active Note',
            icon: <Pin className="w-4 h-4" />,
            shortcut: '',
            execute: () => {
              onPinNote();
              onClose();
            },
          },
          {
            id: 'cmd-duplicate',
            label: 'Duplicate Active Note',
            icon: <Copy className="w-4 h-4" />,
            shortcut: '⌘Shift+D',
            execute: () => {
              onDuplicateNote();
              onClose();
            },
          },
          {
            id: 'cmd-export-one',
            label: 'Export Active Note (.md)',
            icon: <Download className="w-4 h-4" />,
            shortcut: '',
            execute: () => {
              exportNoteAsMarkdown(activeNote);
              onClose();
            },
          },
          {
            id: 'cmd-delete',
            label: 'Move Active Note to Trash',
            icon: <Trash2 className="w-4 h-4 text-red-500" />,
            shortcut: '',
            execute: () => {
              onDeleteNote();
              onClose();
            },
          },
        ]
      : []),
    {
      id: 'cmd-export-all',
      label: 'Export All Notes (ZIP Backup)',
      icon: <Archive className="w-4 h-4" />,
      shortcut: '',
      execute: () => {
        exportAllNotesAsZIP(notes);
        onClose();
      },
    },
    {
      id: 'cmd-settings',
      label: 'Open Settings',
      icon: <SettingsIcon className="w-4 h-4" />,
      shortcut: '',
      execute: () => {
        onOpenSettings();
        onClose();
      },
    },
    {
      id: 'cmd-shortcuts',
      label: 'Open Keyboard Shortcuts',
      icon: <HelpCircle className="w-4 h-4" />,
      shortcut: '⌘/',
      execute: () => {
        onOpenShortcuts();
        onClose();
      },
    },
  ];

  // Note search items
  const noteItems = notes
    .filter((n) => !n.deleted)
    .map((n) => ({
      id: `note-${n.id}`,
      label: n.title || 'Untitled Note',
      icon: <FileText className="w-4 h-4 text-[#a8a29e]" />,
      shortcut: 'Note',
      execute: () => {
        onSelectNote(n.id);
        onClose();
      },
    }));

  // Combined list matching query
  const q = query.toLowerCase().trim();
  const filteredActions = actions.filter((a) => a.label.toLowerCase().includes(q));
  const filteredNotes = noteItems.filter((n) => n.label.toLowerCase().includes(q));

  const allFiltered = [...filteredActions, ...filteredNotes];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, allFiltered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + allFiltered.length) % Math.max(1, allFiltered.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (allFiltered[selectedIndex]) {
        allFiltered[selectedIndex].execute();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-8 sm:pt-20 px-3 sm:px-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100"
      style={{ paddingTop: 'calc(2rem + env(safe-area-inset-top, 0px))' }}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 border-b border-[#e7e5e4] dark:border-[#262626] py-3.5 shrink-0">
          <Search className="w-4 h-4 text-[#a8a29e] dark:text-[#78716c] mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search notes..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm text-[#1c1917] dark:text-[#fafaf9] placeholder-[#a8a29e] focus:outline-none"
          />
          <kbd className="px-2 py-0.5 text-[10px] font-mono font-medium text-[#a8a29e] bg-[#f5f5f4] dark:bg-[#262626] rounded border border-[#e7e5e4] dark:border-[#3f3f46]">
            ESC
          </kbd>
        </div>

        {/* Command Items List */}
        <div className="overflow-y-auto p-2 space-y-0.5 text-xs font-medium flex-1">
          {allFiltered.length === 0 ? (
            <div className="py-8 text-center text-[#a8a29e]">No commands or notes found</div>
          ) : (
            allFiltered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => item.execute()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] font-semibold shadow-2xs'
                      : 'text-[#44403c] dark:text-[#d6d3d1] hover:bg-[#f5f5f4] dark:hover:bg-[#262626]'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.shortcut && (
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                        isSelected
                          ? 'bg-[#333] text-[#e7e5e4] dark:bg-[#e7e5e4] dark:text-[#1c1917]'
                          : 'bg-[#f5f5f4] text-[#78716c] dark:bg-[#262626] dark:text-[#a8a29e]'
                      }`}
                    >
                      {item.shortcut}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#f5f5f4] dark:bg-[#262626]/50 border-t border-[#e7e5e4] dark:border-[#262626] text-[11px] text-[#a8a29e] flex items-center justify-between shrink-0">
          <span>Use ↑↓ to navigate, Enter to select</span>
          <span className="font-mono">⌘P</span>
        </div>
      </div>
    </div>
  );
};
