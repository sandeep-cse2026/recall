import React, { useState, useRef, useEffect } from 'react';
import { Note, ViewMode, Settings } from '../../types/note';
import {
  PanelLeft,
  Pin,
  Copy,
  Download,
  Trash2,
  Command,
  Sun,
  Moon,
  Settings as SettingsIcon,
  Maximize2,
  Minimize2,
  MoreVertical,
  Eye,
  Edit3,
  HelpCircle,
  FileCode,
  Sparkles,
  Share2,
} from 'lucide-react';
import { exportNoteAsMarkdown, exportNoteAsHTML } from '../../lib/exportImport';
import { UserMenu } from '../auth/UserMenu';

interface HeaderProps {
  note: Note | null;
  onUpdateTitle: (title: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  isCopilotOpen: boolean;
  onToggleCopilot: () => void;
  onPin: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onShare: () => void;
  isShared: boolean;
  onOpenCommandPalette: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  onOpenAuthModal: () => void;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
  settings: Settings;
  onUpdateSettings: (newSettings: Partial<Settings>) => void;
}

export const Header: React.FC<HeaderProps> = ({
  note,
  onUpdateTitle,
  viewMode,
  onViewModeChange,
  saveStatus,
  isSidebarOpen,
  onToggleSidebar,
  isCopilotOpen,
  onToggleCopilot,
  onPin,
  onDuplicate,
  onDelete,
  onShare,
  isShared,
  onOpenCommandPalette,
  onOpenSettings,
  onOpenShortcuts,
  onOpenAuthModal,
  isFocusMode,
  onToggleFocusMode,
  settings,
  onUpdateSettings,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showMobileMoreMenu, setShowMobileMoreMenu] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setShowMobileMoreMenu(false);
      }
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    onUpdateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  return (
    <header
      className={`bg-white dark:bg-[#1c1917] border-b border-[#e7e5e4] dark:border-[#262626] px-3 sm:px-6 flex items-center justify-between select-none z-20 shrink-0 gap-2 transition-all ${
        isFocusMode ? 'h-11 sm:h-12 opacity-85 hover:opacity-100' : 'h-14 sm:h-14'
      }`}
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      {/* Left section: Sidebar Toggle & Note Title */}
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1 pr-1">
        {!isFocusMode && (
          <button
            onClick={onToggleSidebar}
            className={`min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors ${
              !isSidebarOpen ? 'bg-[#f5f5f4] dark:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9]' : ''
            }`}
            title="Toggle Sidebar (⌘Shift+F)"
            aria-label="Toggle Sidebar"
          >
            <PanelLeft className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        )}

        {note ? (
          <div className="flex items-center space-x-2 min-w-0 flex-1">
            <input
              type="text"
              value={note.title}
              onChange={(e) => onUpdateTitle(e.target.value)}
              onFocus={() => setIsEditingTitle(true)}
              onBlur={() => setIsEditingTitle(false)}
              placeholder="Untitled Note"
              className={`text-sm sm:text-base font-semibold text-[#1c1917] dark:text-[#fafaf9] bg-transparent border-none focus:outline-none truncate py-1 px-1.5 w-full max-w-[140px] xs:max-w-[200px] sm:max-w-xs md:max-w-md ${
                isEditingTitle ? 'bg-[#f5f5f4] dark:bg-[#262626] rounded-md ring-1 ring-[#e7e5e4] dark:ring-[#3f3f46]' : ''
              }`}
            />

            {/* Save Status Badge (visible on medium+ screens) */}
            <div className="text-[10px] text-[#a8a29e] dark:text-[#78716c] uppercase tracking-wider font-semibold bg-[#f5f5f4] dark:bg-[#262626] px-2 py-0.5 rounded shrink-0 hidden md:inline-block">
              {saveStatus === 'saving' && 'Saving...'}
              {saveStatus === 'saved' && 'Saved'}
              {saveStatus === 'unsaved' && 'Unsaved'}
            </div>
          </div>
        ) : (
          <span className="text-sm font-medium text-[#a8a29e] truncate">No note selected</span>
        )}
      </div>

      {/* Center section: View Mode Toggles (Desktop & Tablet) */}
      <div className="hidden md:flex items-center gap-1 bg-[#f5f5f4] dark:bg-[#262626] p-1 rounded-lg border border-[#e7e5e4] dark:border-[#3f3f46] text-xs font-medium shrink-0">
        <button
          onClick={() => onViewModeChange('editor')}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
            viewMode === 'editor'
              ? 'bg-white dark:bg-[#1c1917] text-[#1c1917] dark:text-[#fafaf9] shadow-xs font-semibold'
              : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-white/60 dark:hover:bg-[#1c1917]/60'
          }`}
          title="Editor Only"
        >
          Editor
        </button>

        <button
          onClick={() => onViewModeChange('split')}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
            viewMode === 'split'
              ? 'bg-white dark:bg-[#1c1917] text-[#1c1917] dark:text-[#fafaf9] shadow-xs font-semibold'
              : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-white/60 dark:hover:bg-[#1c1917]/60'
          }`}
          title="Split View"
        >
          Split
        </button>

        <button
          onClick={() => onViewModeChange('preview')}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
            viewMode === 'preview'
              ? 'bg-white dark:bg-[#1c1917] text-[#1c1917] dark:text-[#fafaf9] shadow-xs font-semibold'
              : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-white/60 dark:hover:bg-[#1c1917]/60'
          }`}
          title="Preview Only"
        >
          Preview
        </button>
      </div>

      {/* Mobile Single-Tap View Toggle Pill (<768px) */}
      <div className="flex md:hidden items-center bg-[#f5f5f4] dark:bg-[#262626] p-0.5 rounded-lg border border-[#e7e5e4] dark:border-[#3f3f46] shrink-0">
        <button
          onClick={() => onViewModeChange('editor')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center space-x-1 transition-all ${
            viewMode === 'editor' || viewMode === 'split'
              ? 'bg-white dark:bg-[#1c1917] text-[#1c1917] dark:text-[#fafaf9] shadow-xs font-semibold'
              : 'text-[#78716c] dark:text-[#a8a29e]'
          }`}
          title="Switch to Editor"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Edit</span>
        </button>

        <button
          onClick={() => onViewModeChange('preview')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center space-x-1 transition-all ${
            viewMode === 'preview'
              ? 'bg-white dark:bg-[#1c1917] text-[#1c1917] dark:text-[#fafaf9] shadow-xs font-semibold'
              : 'text-[#78716c] dark:text-[#a8a29e]'
          }`}
          title="Switch to Preview"
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Preview</span>
        </button>
      </div>

      {/* Right section: Actions, Auth & Settings */}
      <div className="flex items-center space-x-0.5 sm:space-x-1 shrink-0">
        {note && (
          <>
            {/* Desktop Action Buttons */}
            <button
              onClick={onPin}
              className={`hidden lg:flex p-2 rounded-lg transition-colors ${
                note.pinned
                  ? 'bg-[#e7e5e4] dark:bg-[#262626] text-amber-500 fill-amber-500'
                  : 'text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626]'
              }`}
              title={note.pinned ? 'Unpin Note' : 'Pin Note'}
            >
              <Pin className="w-4 h-4" />
            </button>

            <button
              onClick={onDuplicate}
              className="hidden xl:flex p-2 rounded-lg text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
              title="Duplicate Note"
            >
              <Copy className="w-4 h-4" />
            </button>

            <button
              onClick={onShare}
              className={`hidden lg:flex p-2 rounded-lg transition-colors ${
                isShared
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626]'
              }`}
              title={isShared ? 'Note is shared (manage link)' : 'Share Note'}
            >
              <Share2 className="w-4 h-4" />
            </button>

            {/* Export Dropdown (Desktop/Tablet) */}
            <div className="relative hidden md:block" ref={exportMenuRef}>
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="p-2 rounded-lg text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
                title="Export"
              >
                <Download className="w-4 h-4" />
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-[#262626] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-xl shadow-xl py-1 text-xs font-medium text-[#1c1917] dark:text-[#fafaf9] z-50 animate-in fade-in duration-100">
                  <button
                    onClick={() => {
                      exportNoteAsMarkdown(note);
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#f5f5f4] dark:hover:bg-[#1c1917] flex items-center space-x-2"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Export as .md</span>
                  </button>
                  <button
                    onClick={() => {
                      const rendered = document.querySelector('.markdown-body')?.innerHTML || '';
                      exportNoteAsHTML(note, rendered);
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#f5f5f4] dark:hover:bg-[#1c1917] flex items-center space-x-2"
                  >
                    <FileCode className="w-3.5 h-3.5 text-purple-500" />
                    <span>Export as .html</span>
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={onDelete}
              className="hidden lg:flex p-2 rounded-lg text-[#78716c] hover:text-red-600 dark:hover:text-red-400 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
              title="Delete Note"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}

        {/* AI Copilot Toggle Button */}
        <button
          onClick={onToggleCopilot}
          className={`min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
            isCopilotOpen
              ? 'bg-emerald-600 text-white shadow-emerald-500/20'
              : 'bg-emerald-500/10 dark:bg-emerald-500/20 hover:bg-emerald-500/20 dark:hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-300/40 dark:border-emerald-700/50'
          }`}
          title="AI Copilot (Ask notes, summary, diagrams, flashcards)"
          aria-label="Toggle AI Copilot"
        >
          <Sparkles className={`w-3.5 h-3.5 ${isCopilotOpen ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
          <span className="hidden xs:inline">AI Copilot</span>
        </button>

        {/* Distraction-Free Focus Mode Toggle (Tablet/Desktop) */}
        <button
          onClick={onToggleFocusMode}
          className={`hidden sm:flex p-2 rounded-lg text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors ${
            isFocusMode ? 'bg-[#e7e5e4] dark:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9]' : ''
          }`}
          title={isFocusMode ? 'Exit Focus Mode' : 'Focus Mode (Distraction-free)'}
        >
          {isFocusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* Command Palette button (Desktop/Tablet) */}
        <button
          onClick={onOpenCommandPalette}
          className="hidden sm:flex p-2 rounded-lg text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
          title="Command Palette (⌘P)"
        >
          <Command className="w-4 h-4" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
          title={`Theme: ${settings.theme}`}
          aria-label="Toggle Theme"
        >
          {settings.theme === 'dark' ? (
            <Moon className="w-4 h-4" />
          ) : settings.theme === 'light' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <span className="text-xs font-mono font-bold">A</span>
          )}
        </button>

        {/* Settings button (Desktop/Tablet) */}
        <button
          onClick={onOpenSettings}
          className="hidden sm:flex p-2 rounded-lg text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
          title="Settings"
          aria-label="Open Settings"
        >
          <SettingsIcon className="w-4 h-4" />
        </button>

        {/* Mobile Overflow Menu Button (<768px) */}
        <div className="relative md:hidden" ref={mobileMenuRef}>
          <button
            onClick={() => setShowMobileMoreMenu(!showMobileMoreMenu)}
            className="p-2 text-[#78716c] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] rounded-lg transition-colors"
            title="More actions"
            aria-label="More actions"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMobileMoreMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-xl shadow-2xl py-1 text-xs font-medium text-[#1c1917] dark:text-[#fafaf9] z-50 animate-in fade-in zoom-in-95 duration-100">
              {note && (
                <>
                  <button
                    onClick={() => {
                      onPin();
                      setShowMobileMoreMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
                  >
                    <Pin className="w-4 h-4 text-amber-500" />
                    <span>{note.pinned ? 'Unpin Note' : 'Pin Note'}</span>
                  </button>

                  <button
                    onClick={() => {
                      onDuplicate();
                      setShowMobileMoreMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
                  >
                    <Copy className="w-4 h-4 text-blue-500" />
                    <span>Duplicate Note</span>
                  </button>

                  <button
                    onClick={() => {
                      onShare();
                      setShowMobileMoreMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
                  >
                    <Share2 className={`w-4 h-4 ${isShared ? 'text-emerald-500' : ''}`} />
                    <span>{isShared ? 'Manage Share Link' : 'Share Note'}</span>
                  </button>

                  <button
                    onClick={() => {
                      exportNoteAsMarkdown(note);
                      setShowMobileMoreMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
                  >
                    <Download className="w-4 h-4 text-emerald-500" />
                    <span>Export as Markdown</span>
                  </button>

                  <button
                    onClick={() => {
                      const rendered = document.querySelector('.markdown-body')?.innerHTML || '';
                      exportNoteAsHTML(note, rendered);
                      setShowMobileMoreMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
                  >
                    <FileCode className="w-4 h-4 text-purple-500" />
                    <span>Export as HTML</span>
                  </button>

                  <button
                    onClick={() => {
                      onDelete();
                      setShowMobileMoreMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 flex items-center space-x-2.5"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Move to Trash</span>
                  </button>

                  <div className="my-1 border-t border-[#e7e5e4] dark:border-[#262626]" />
                </>
              )}

              <button
                onClick={() => {
                  onToggleFocusMode();
                  setShowMobileMoreMenu(false);
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
              >
                {isFocusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                <span>{isFocusMode ? 'Exit Focus Mode' : 'Focus Mode'}</span>
              </button>

              <button
                onClick={() => {
                  onOpenCommandPalette();
                  setShowMobileMoreMenu(false);
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
              >
                <Command className="w-4 h-4" />
                <span>Command Palette</span>
              </button>

              <button
                onClick={() => {
                  onOpenSettings();
                  setShowMobileMoreMenu(false);
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
              >
                <SettingsIcon className="w-4 h-4" />
                <span>Settings</span>
              </button>

              <button
                onClick={() => {
                  onOpenShortcuts();
                  setShowMobileMoreMenu(false);
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2.5"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Keyboard Shortcuts</span>
              </button>
            </div>
          )}
        </div>

        {/* Cloud Sync & User Profile */}
        <div className="pl-0.5 sm:pl-1">
          <UserMenu onOpenAuthModal={onOpenAuthModal} saveStatus={saveStatus} />
        </div>
      </div>
    </header>
  );
};
