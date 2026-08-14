import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from '../sidebar/Sidebar';
import { Header } from './Header';
import { StatusBar } from './StatusBar';
import { MarkdownEditor } from '../editor/MarkdownEditor';
import { MarkdownPreview } from '../preview/MarkdownPreview';
import { CommandPalette } from '../command-palette/CommandPalette';
import { SettingsModal } from '../settings/SettingsModal';
import { ShortcutsModal } from '../shortcuts/ShortcutsModal';
import { AuthModal } from '../auth/AuthModal';
import { ToastContainer } from '../ui/Toast';
import { AICopilotDrawer } from '../ai/AICopilotDrawer';
import { AIStudyModal } from '../ai/AIStudyModal';
import { AISmartMetadataModal } from '../ai/AISmartMetadataModal';
import { ShareModal } from '../share/ShareModal';
import { useNotes } from '../../hooks/useNotes';
import { useFirebaseAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { DEFAULT_SETTINGS, getSettingsFromStorage, saveSettingsToStorage } from '../../lib/storage';
import { Settings, ViewMode, ToastMessage } from '../../types/note';
import { Plus, PanelLeft } from 'lucide-react';

export const AppLayout: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((msg: ToastMessage) => {
    setToasts((prev) => [...prev, msg]);
  }, []);

  const handleDismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const { user } = useFirebaseAuth();

  const {
    notes,
    sortedNotes,
    activeNote,
    activeNoteId,
    setActiveNoteId,
    searchQuery,
    setSearchQuery,
    filter,
    setFilter,
    allTags,
    saveStatus,
    loading,
    createNote,
    updateNoteContentOrTitle,
    renameNote,
    duplicateNote,
    togglePin,
    toggleShare,
    moveToTrash,
    restoreFromTrash,
    deletePermanently,
    emptyTrash,
    importNotes,
  } = useNotes(user, addToast);

  // Settings & Theme
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const [, setTheme] = useTheme(settings.theme);

  // Responsive Screen Detection & Orientation
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );
  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  const isDesktop = windowWidth >= 1024;

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Load settings on mount
  useEffect(() => {
    getSettingsFromStorage().then((s) => {
      setSettings(s);
      setTheme(s.theme);
    });
  }, [setTheme]);

  const updateSettings = (partial: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettingsToStorage(next);
      if (partial.theme) setTheme(partial.theme);
      return next;
    });
  };

  // UI States
  const [isSidebarOpen, setIsSidebarOpen] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isStudyModalOpen, setIsStudyModalOpen] = useState(false);
  const [isMetadataModalOpen, setIsMetadataModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const activeNoteIdRef = useRef(activeNoteId);
  useEffect(() => {
    activeNoteIdRef.current = activeNoteId;
  }, [activeNoteId]);

  // Resizable split divider drag state
  const [isDraggingDivider, setIsDraggingDivider] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Synchronized scroll sync flag to prevent loop
  const isSyncingScroll = useRef(false);

  // Effective view mode: on mobile (<768px), fallback 'split' to 'editor'
  const effectiveViewMode: ViewMode =
    isMobile && settings.viewMode === 'split' ? 'editor' : settings.viewMode;

  // Handle Global Keyboard Shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const isCmd = e.metaKey || e.ctrlKey;
      const key = e.key ? e.key.toLowerCase() : '';
      const code = e.code || '';

      if (isCmd && (key === 'n' || code === 'KeyN')) {
        e.preventDefault();
        e.stopPropagation();
        createNote();
        if (isMobile) setIsSidebarOpen(false);
      } else if (isCmd && (key === 'k' || code === 'KeyK')) {
        e.preventDefault();
        e.stopPropagation();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if (isCmd && !e.shiftKey && (key === 'p' || code === 'KeyP')) {
        e.preventDefault();
        e.stopPropagation();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if (isCmd && e.shiftKey && (key === 'p' || code === 'KeyP')) {
        e.preventDefault();
        e.stopPropagation();
        const modes: ViewMode[] = isMobile ? ['editor', 'preview'] : ['editor', 'split', 'preview'];
        setSettings((prev) => {
          const nextIdx = (modes.indexOf(prev.viewMode) + 1) % modes.length;
          const next = { ...prev, viewMode: modes[nextIdx] };
          saveSettingsToStorage(next);
          return next;
        });
      } else if (isCmd && e.shiftKey && (key === 'd' || code === 'KeyD')) {
        e.preventDefault();
        e.stopPropagation();
        if (activeNoteIdRef.current) duplicateNote(activeNoteIdRef.current);
      } else if (isCmd && e.shiftKey && (key === 'f' || code === 'KeyF')) {
        e.preventDefault();
        e.stopPropagation();
        setIsSidebarOpen((prev) => !prev);
      } else if (isCmd && (key === '/' || code === 'Slash')) {
        e.preventDefault();
        e.stopPropagation();
        setIsShortcutsOpen((prev) => !prev);
      } else if (key === 'escape') {
        setIsCommandPaletteOpen(false);
        setIsSettingsOpen(false);
        setIsShortcutsOpen(false);
        setIsAuthModalOpen(false);
        if (isMobile && isSidebarOpen) setIsSidebarOpen(false);
        if (isFocusMode) setIsFocusMode(false);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, [createNote, duplicateNote, isMobile, isSidebarOpen, isFocusMode]);

  // Handle Split Divider Resize Drag (Touch & Mouse friendly)
  const handleStartDividerDrag = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDraggingDivider(true);
  };

  useEffect(() => {
    const handleMove = (clientX: number) => {
      if (!isDraggingDivider || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawPercent = ((clientX - rect.left) / rect.width) * 100;
      // Clamp between 20% and 80%
      const clamped = Math.max(20, Math.min(80, Math.round(rawPercent)));
      updateSettings({ editorWidthPercent: clamped });
    };

    const handleMouseMove = (e: MouseEvent) => {
      handleMove(e.clientX);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 0) {
        handleMove(e.touches[0].clientX);
      }
    };

    const handleEnd = () => {
      setIsDraggingDivider(false);
    };

    if (isDraggingDivider) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleEnd);
      document.addEventListener('touchmove', handleTouchMove);
      document.addEventListener('touchend', handleEnd);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
    };
  }, [isDraggingDivider]);

  // Synchronized Scroll Handlers
  const handleEditorScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (!settings.syncScroll || effectiveViewMode !== 'split' || isSyncingScroll.current) return;
    const editor = e.currentTarget;
    const preview = document.querySelector('.markdown-body')?.parentElement;
    if (preview) {
      isSyncingScroll.current = true;
      const percentage = editor.scrollTop / (editor.scrollHeight - editor.clientHeight || 1);
      preview.scrollTop = percentage * (preview.scrollHeight - preview.clientHeight);
      setTimeout(() => {
        isSyncingScroll.current = false;
      }, 50);
    }
  };

  const handlePreviewScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!settings.syncScroll || effectiveViewMode !== 'split' || isSyncingScroll.current) return;
    const preview = e.currentTarget;
    const editor = document.querySelector('textarea');
    if (editor) {
      isSyncingScroll.current = true;
      const percentage = preview.scrollTop / (preview.scrollHeight - preview.clientHeight || 1);
      editor.scrollTop = percentage * (editor.scrollHeight - editor.clientHeight);
      setTimeout(() => {
        isSyncingScroll.current = false;
      }, 50);
    }
  };

  if (loading) {
    return (
      <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#fafaf9] dark:bg-[#121214] text-[#a8a29e] text-xs font-mono space-y-2">
        <span className="text-xl animate-spin">◒</span>
        <span>Loading Notes...</span>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[#fafaf9] dark:bg-[#121214] text-[#1c1917] dark:text-[#fafaf9] relative">
      {/* App Header */}
      <Header
        note={activeNote}
        onUpdateTitle={(title) => activeNoteId && updateNoteContentOrTitle(activeNoteId, { title })}
        viewMode={effectiveViewMode}
        onViewModeChange={(viewMode) => updateSettings({ viewMode })}
        saveStatus={saveStatus}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        isCopilotOpen={isCopilotOpen}
        onToggleCopilot={() => setIsCopilotOpen((prev) => !prev)}
        onPin={() => activeNoteId && togglePin(activeNoteId)}
        onDuplicate={() => activeNoteId && duplicateNote(activeNoteId)}
        onDelete={() => activeNoteId && moveToTrash(activeNoteId)}
        onShare={() => setIsShareModalOpen(true)}
        isShared={Boolean(activeNote?.shared)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        isFocusMode={isFocusMode}
        onToggleFocusMode={() => setIsFocusMode((prev) => !prev)}
        settings={settings}
        onUpdateSettings={updateSettings}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden relative min-h-0">
        {/* Desktop / Persistent Sidebar (>=1024px) */}
        {!isFocusMode && isDesktop && (
          <div
            className={`h-full transition-all duration-200 ease-in-out shrink-0 ${
              isSidebarOpen ? 'w-64 xl:w-72 2xl:w-80' : 'w-0 overflow-hidden'
            }`}
          >
            <Sidebar
              notes={sortedNotes}
              activeNoteId={activeNoteId}
              onSelectNote={setActiveNoteId}
              onCreateNote={createNote}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              filter={filter}
              onFilterChange={setFilter}
              allTags={allTags}
              onPin={togglePin}
              onDuplicate={duplicateNote}
              onRenameNote={renameNote}
              onDelete={moveToTrash}
              onRestore={restoreFromTrash}
              onDeletePermanent={deletePermanently}
              onEmptyTrash={emptyTrash}
              onImportNotes={importNotes}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onOpenShortcuts={() => setIsShortcutsOpen(true)}
            />
          </div>
        )}

        {/* Mobile / Tablet Drawer Sidebar (<1024px) */}
        {!isFocusMode && !isDesktop && isSidebarOpen && (
          <div className="fixed inset-0 z-40 flex">
            {/* Backdrop with tap to dismiss */}
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
              onClick={() => setIsSidebarOpen(false)}
            />

            {/* Slide-out Drawer */}
            <div className="relative z-50 w-[85vw] max-w-xs h-full bg-[#f5f5f4] dark:bg-[#1c1917] shadow-2xl animate-in slide-in-from-left duration-200">
              <Sidebar
                notes={sortedNotes}
                activeNoteId={activeNoteId}
                onSelectNote={(id) => {
                  setActiveNoteId(id);
                  setIsSidebarOpen(false);
                }}
                onCreateNote={() => {
                  createNote();
                  setIsSidebarOpen(false);
                }}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                filter={filter}
                onFilterChange={setFilter}
                allTags={allTags}
                onPin={togglePin}
                onDuplicate={duplicateNote}
                onRenameNote={renameNote}
                onDelete={moveToTrash}
                onRestore={restoreFromTrash}
                onDeletePermanent={deletePermanently}
                onEmptyTrash={emptyTrash}
                onImportNotes={importNotes}
                onCloseMobileSidebar={() => setIsSidebarOpen(false)}
                onOpenSettings={() => {
                  setIsSidebarOpen(false);
                  setIsSettingsOpen(true);
                }}
                onOpenShortcuts={() => {
                  setIsSidebarOpen(false);
                  setIsShortcutsOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {/* Editor & Preview Main Region */}
        <div className="flex-1 flex flex-col h-full min-w-0 bg-[#fafaf9] dark:bg-[#121214] overflow-hidden">
          {activeNote ? (
            <div ref={containerRef} className="flex-1 flex h-full min-h-0 relative overflow-hidden">
              {/* Editor Pane */}
              {(effectiveViewMode === 'editor' || effectiveViewMode === 'split') && (
                <div
                  style={{
                    width:
                      effectiveViewMode === 'split'
                        ? `${settings.editorWidthPercent}%`
                        : '100%',
                  }}
                  className="h-full min-w-0"
                >
                  <MarkdownEditor
                    content={activeNote.content}
                    onChange={(content) =>
                      updateNoteContentOrTitle(activeNote.id, { content })
                    }
                    settings={settings}
                    onScroll={handleEditorScroll}
                  />
                </div>
              )}

              {/* Resizable Split Divider with enlarged touch hit area */}
              {effectiveViewMode === 'split' && (
                <div
                  onMouseDown={handleStartDividerDrag}
                  onTouchStart={handleStartDividerDrag}
                  className="relative group w-2 hover:w-2 cursor-col-resize z-20 shrink-0 flex items-center justify-center -mx-1"
                >
                  <div
                    className={`w-1 h-full transition-colors ${
                      isDraggingDivider
                        ? 'bg-[#1c1917] dark:bg-[#fafaf9]'
                        : 'bg-[#e7e5e4] dark:bg-[#262626] group-hover:bg-[#a8a29e] dark:group-hover:bg-[#52525b]'
                    }`}
                  />
                </div>
              )}

              {/* Preview Pane */}
              {(effectiveViewMode === 'preview' || effectiveViewMode === 'split') && (
                <div
                  style={{
                    width:
                      effectiveViewMode === 'split'
                        ? `${100 - settings.editorWidthPercent}%`
                        : '100%',
                  }}
                  className="h-full min-w-0"
                >
                  <MarkdownPreview
                    content={activeNote.content}
                    onContentChange={(content) =>
                      updateNoteContentOrTitle(activeNote.id, { content })
                    }
                    settings={settings}
                    onScroll={handlePreviewScroll}
                    onCopyCode={() =>
                      addToast({
                        id: Date.now().toString(),
                        message: 'Code block copied to clipboard',
                        type: 'success',
                      })
                    }
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-[#a8a29e] space-y-4">
              <p className="text-base font-semibold text-[#78716c] dark:text-[#a8a29e]">
                No note selected
              </p>
              <p className="max-w-xs text-xs leading-relaxed">
                Choose a note from the sidebar or start fresh with a new one.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  onClick={() => createNote()}
                  className="min-h-[44px] px-4 py-2 bg-white border border-[#e7e5e4] dark:bg-[#262626] dark:border-[#3f3f46] text-[#1c1917] dark:text-[#fafaf9] font-semibold rounded-lg hover:bg-[#fafaf9] transition-colors shadow-xs flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Note</span>
                </button>
                {!isDesktop && (
                  <button
                    onClick={() => setIsSidebarOpen(true)}
                    className="min-h-[44px] px-4 py-2 bg-[#e7e5e4] dark:bg-[#1c1917] text-[#1c1917] dark:text-[#fafaf9] font-medium rounded-lg hover:bg-[#d6d3d1] transition-colors flex items-center space-x-2"
                  >
                    <PanelLeft className="w-4 h-4" />
                    <span>Open Notes List</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Status Bar */}
          {!isFocusMode && (
            <StatusBar
              content={activeNote ? activeNote.content : ''}
              saveStatus={saveStatus}
              viewMode={effectiveViewMode}
            />
          )}
        </div>
      </div>

      {/* Command Palette (Responsive Dialog) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        notes={notes}
        activeNote={activeNote}
        onSelectNote={setActiveNoteId}
        onCreateNote={createNote}
        onViewModeChange={(mode) => updateSettings({ viewMode: mode })}
        onPinNote={() => activeNoteId && togglePin(activeNoteId)}
        onDuplicateNote={() => activeNoteId && duplicateNote(activeNoteId)}
        onDeleteNote={() => activeNoteId && moveToTrash(activeNoteId)}
        onToggleTheme={() => {
          const isDark = document.documentElement.classList.contains('dark');
          updateSettings({ theme: isDark ? 'light' : 'dark' });
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onEmptyTrash={emptyTrash}
        onOpenCopilot={() => setIsCopilotOpen(true)}
        onOpenStudyMode={() => setIsStudyModalOpen(true)}
        onOpenMetadataModal={() => setIsMetadataModalOpen(true)}
      />

      {/* Settings Modal (Responsive) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        notes={notes}
        onImportNotes={importNotes}
      />

      {/* Keyboard Shortcuts Modal (Responsive) */}
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />

      {/* Firebase Auth Modal (Responsive) */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />

      {/* Share Note Modal */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        note={activeNote}
        userId={user?.uid || null}
        onToggleShare={toggleShare}
      />

      {/* AI Copilot Drawer */}
      <AICopilotDrawer
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        activeNote={activeNote}
        allNotes={notes.filter((n) => !n.deleted)}
        onInsertMarkdown={(markdown) => {
          if (activeNote) {
            updateNoteContentOrTitle(activeNote.id, {
              content: activeNote.content + markdown,
            });
            addToast({
              id: Date.now().toString(),
              message: 'Inserted content into note',
              type: 'success',
            });
          }
        }}
        onOpenStudyMode={() => {
          setIsStudyModalOpen(true);
        }}
        onOpenMetadataModal={() => {
          setIsMetadataModalOpen(true);
        }}
        onSelectNote={(id) => {
          setActiveNoteId(id);
        }}
      />

      {/* AI Study Mode Modal */}
      <AIStudyModal
        isOpen={isStudyModalOpen}
        onClose={() => setIsStudyModalOpen(false)}
        noteTitle={activeNote?.title || 'Note'}
        noteContent={activeNote?.content || ''}
      />

      {/* AI Smart Metadata Modal */}
      {activeNote && (
        <AISmartMetadataModal
          isOpen={isMetadataModalOpen}
          onClose={() => setIsMetadataModalOpen(false)}
          currentTitle={activeNote.title}
          currentTags={activeNote.tags || []}
          content={activeNote.content}
          onApplyTitle={(title) => {
            updateNoteContentOrTitle(activeNote.id, { title });
            addToast({
              id: Date.now().toString(),
              message: `Title updated to: ${title}`,
              type: 'success',
            });
          }}
          onApplyTags={(tags) => {
            updateNoteContentOrTitle(activeNote.id, { tags });
            addToast({
              id: Date.now().toString(),
              message: `Updated tags (${tags.length})`,
              type: 'success',
            });
          }}
        />
      )}

      {/* Toasts */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
};
