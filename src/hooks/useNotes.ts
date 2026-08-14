import { useState, useEffect, useCallback, useRef } from 'react';
import { User } from 'firebase/auth';
import { Note, SidebarFilter, ToastMessage } from '../types/note';
import {
  getAllNotesFromStorage,
  saveNoteToStorage,
  deleteNoteFromStorage,
  saveNotesToStorageBulk,
} from '../lib/storage';
import {
  subscribeToUserNotes,
  saveNoteToFirestore,
  deleteNoteFromFirestore,
  saveNotesToFirestoreBulk,
} from '../lib/firebase';
import { extractTagsFromContent, extractTitleFromContent, getSeedNotes } from '../lib/markdown';

export function useNotes(user: User | null, onToast?: (msg: ToastMessage) => void) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filter, setFilter] = useState<SidebarFilter>('all');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [loading, setLoading] = useState<boolean>(true);

  // Debounce save timer
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const userRef = useRef<User | null>(user);
  userRef.current = user;

  // Load notes initially from local IndexedDB first for instant UI response
  useEffect(() => {
    let mounted = true;
    getAllNotesFromStorage().then((localNotes) => {
      if (mounted) {
        if (localNotes && localNotes.length > 0) {
          setNotes(localNotes);
          if (!activeNoteId) {
            const firstActive = localNotes.find((n) => !n.deleted) || localNotes[0];
            if (firstActive) setActiveNoteId(firstActive.id);
          }
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // When user auth is available, subscribe to Firestore real-time updates
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    let initialSyncDone = false;

    const unsubscribe = subscribeToUserNotes(
      user.uid,
      async (firestoreNotes) => {
        if (!initialSyncDone) {
          initialSyncDone = true;
          // If firestore is empty for this user, seed from local storage or default seeds
          if (firestoreNotes.length === 0) {
            const localNotes = await getAllNotesFromStorage();
            const notesToUpload = localNotes.length > 0 ? localNotes : getSeedNotes();
            await saveNotesToFirestoreBulk(user.uid, notesToUpload);
            await saveNotesToStorageBulk(notesToUpload);
            setNotes(notesToUpload);
            if (notesToUpload.length > 0 && !activeNoteId) {
              const firstActive = notesToUpload.find((n) => !n.deleted) || notesToUpload[0];
              if (firstActive) setActiveNoteId(firstActive.id);
            }
          } else {
            // Keep local IndexedDB updated with cloud state
            await saveNotesToStorageBulk(firestoreNotes);
            setNotes(firestoreNotes);
            if (firestoreNotes.length > 0 && !activeNoteId) {
              const firstActive = firestoreNotes.find((n) => !n.deleted) || firestoreNotes[0];
              if (firstActive) setActiveNoteId(firstActive.id);
            }
          }
          setLoading(false);
        } else {
          // Continuous updates from Firestore
          await saveNotesToStorageBulk(firestoreNotes);
          setNotes(firestoreNotes);
        }
      },
      (err) => {
        console.warn('Firestore subscription fallback to local cache:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Active note
  const activeNote = notes.find((n) => n.id === activeNoteId) || null;

  /**
   * Helper to persist a note to both Firestore (if logged in) and IndexedDB
   */
  const persistNote = useCallback(async (note: Note) => {
    await saveNoteToStorage(note);
    if (userRef.current) {
      try {
        await saveNoteToFirestore(userRef.current.uid, note);
      } catch (err) {
        console.warn('Could not save note to Firestore:', err);
      }
    }
  }, []);

  /**
   * Auto-save note content/title changes with debouncing and heading auto-detection
   */
  const updateNoteContentOrTitle = useCallback(
    (id: string, fields: Partial<Pick<Note, 'title' | 'content' | 'pinned' | 'tags'>>) => {
      setSaveStatus('unsaved');

      setNotes((prevNotes) =>
        prevNotes.map((n) => {
          if (n.id !== id) return n;

          const updatedContent = fields.content !== undefined ? fields.content : n.content;
          const updatedPinned = fields.pinned !== undefined ? fields.pinned : n.pinned;

          // Check if we should auto-extract heading as title
          let updatedTitle = fields.title !== undefined ? fields.title : n.title;
          const currentTrimmedTitle = n.title.trim().toLowerCase();
          const isDefaultTitle =
            !currentTrimmedTitle ||
            currentTrimmedTitle === 'untitled note' ||
            currentTrimmedTitle === 'untitled';

          // If content was updated, title wasn't manually passed, and current title is default (or was auto-extracted from heading)
          if (fields.content !== undefined && fields.title === undefined && isDefaultTitle) {
            const extracted = extractTitleFromContent(updatedContent);
            if (extracted) {
              updatedTitle = extracted;
            }
          }

          const baseTags = fields.tags !== undefined ? fields.tags : n.tags;
          const updatedTags = extractTagsFromContent(updatedContent, baseTags);

          return {
            ...n,
            title: updatedTitle,
            content: updatedContent,
            pinned: updatedPinned,
            updatedAt: Date.now(),
            tags: updatedTags,
          };
        })
      );

      // Debounce DB persistence
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      setSaveStatus('saving');

      saveTimeoutRef.current = setTimeout(async () => {
        setNotes((currentNotes) => {
          const noteToSave = currentNotes.find((item) => item.id === id);
          if (noteToSave) {
            persistNote(noteToSave).then(() => {
              setSaveStatus('saved');
            });
          }
          return currentNotes;
        });
      }, 400);
    },
    [persistNote]
  );

  /**
   * Explicitly rename a note
   */
  const renameNote = useCallback(
    async (id: string, newTitle: string) => {
      const cleanTitle = newTitle.trim() || 'Untitled Note';
      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== id) return n;
          const updated = { ...n, title: cleanTitle, updatedAt: Date.now() };
          persistNote(updated);
          return updated;
        })
      );
      setSaveStatus('saved');
      if (onToast) {
        onToast({ id: Date.now().toString(), message: 'Note renamed', type: 'info' });
      }
    },
    [persistNote, onToast]
  );

  /**
   * Create a new note
   */
  const createNote = useCallback(
    async (title?: string, content: string = '') => {
      const extractedTitle = extractTitleFromContent(content);
      const finalTitle = title?.trim() || extractedTitle || 'Untitled Note';

      const newNote: Note = {
        id: 'note-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        title: finalTitle,
        content,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        pinned: false,
        deleted: false,
        tags: extractTagsFromContent(content),
      };

      await persistNote(newNote);
      setNotes((prev) => [newNote, ...prev]);
      setActiveNoteId(newNote.id);
      setSaveStatus('saved');

      if (onToast) {
        onToast({ id: Date.now().toString(), message: 'New note created', type: 'info' });
      }

      return newNote;
    },
    [persistNote, onToast]
  );

  /**
   * Duplicate note
   */
  const duplicateNote = useCallback(
    async (id: string) => {
      const source = notes.find((n) => n.id === id);
      if (!source) return;

      const duplicated: Note = {
        id: 'note-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        title: `${source.title} (Copy)`,
        content: source.content,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        pinned: false,
        deleted: false,
        tags: [...source.tags],
      };

      await persistNote(duplicated);
      setNotes((prev) => [duplicated, ...prev]);
      setActiveNoteId(duplicated.id);

      if (onToast) {
        onToast({ id: Date.now().toString(), message: 'Note duplicated', type: 'success' });
      }
    },
    [notes, persistNote, onToast]
  );

  /**
   * Toggle Pin status
   */
  const togglePin = useCallback(
    async (id: string) => {
      const note = notes.find((n) => n.id === id);
      if (!note) return;

      const updated = { ...note, pinned: !note.pinned, updatedAt: Date.now() };
      await persistNote(updated);

      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));

      if (onToast) {
        onToast({
          id: Date.now().toString(),
          message: updated.pinned ? 'Note pinned to top' : 'Note unpinned',
          type: 'info',
        });
      }
    },
    [notes, persistNote, onToast]
  );

  /**
   * Toggle public read-only share link
   */
  const toggleShare = useCallback(
    async (id: string) => {
      const note = notes.find((n) => n.id === id);
      if (!note) return;

      const updated = { ...note, shared: !note.shared, updatedAt: Date.now() };
      await persistNote(updated);

      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));

      if (onToast) {
        onToast({
          id: Date.now().toString(),
          message: updated.shared ? 'Public link enabled' : 'Public link disabled',
          type: 'info',
        });
      }

      return updated;
    },
    [notes, persistNote, onToast]
  );

  /**
   * Soft delete (Move to Trash)
   */
  const moveToTrash = useCallback(
    async (id: string) => {
      const note = notes.find((n) => n.id === id);
      if (!note) return;

      const updated = { ...note, deleted: true, updatedAt: Date.now() };
      await persistNote(updated);

      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));

      // If active note was trashed, pick another note
      if (activeNoteId === id) {
        const nextNote = notes.find((n) => n.id !== id && !n.deleted);
        setActiveNoteId(nextNote ? nextNote.id : null);
      }

      if (onToast) {
        onToast({
          id: Date.now().toString(),
          message: 'Note moved to trash',
          type: 'warning',
          action: {
            label: 'Undo',
            onClick: () => {
              const restored = { ...note, deleted: false, updatedAt: Date.now() };
              persistNote(restored).then(() => {
                setNotes((prev) => prev.map((n) => (n.id === id ? restored : n)));
                setActiveNoteId(id);
              });
            },
          },
        });
      }
    },
    [notes, activeNoteId, persistNote, onToast]
  );

  /**
   * Restore note from trash
   */
  const restoreFromTrash = useCallback(
    async (id: string) => {
      const note = notes.find((n) => n.id === id);
      if (!note) return;

      const updated = { ...note, deleted: false, updatedAt: Date.now() };
      await persistNote(updated);

      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
      setActiveNoteId(id);

      if (onToast) {
        onToast({ id: Date.now().toString(), message: 'Note restored', type: 'success' });
      }
    },
    [notes, persistNote, onToast]
  );

  /**
   * Delete permanently
   */
  const deletePermanently = useCallback(
    async (id: string) => {
      await deleteNoteFromStorage(id);
      if (userRef.current) {
        try {
          await deleteNoteFromFirestore(userRef.current.uid, id);
        } catch (e) {
          console.warn('Firestore note deletion error:', e);
        }
      }

      setNotes((prev) => prev.filter((n) => n.id !== id));

      if (activeNoteId === id) {
        const nextNote = notes.find((n) => n.id !== id && !n.deleted);
        setActiveNoteId(nextNote ? nextNote.id : null);
      }

      if (onToast) {
        onToast({ id: Date.now().toString(), message: 'Note permanently deleted', type: 'info' });
      }
    },
    [notes, activeNoteId, onToast]
  );

  /**
   * Empty trash
   */
  const emptyTrash = useCallback(async () => {
    const trashed = notes.filter((n) => n.deleted);
    for (const item of trashed) {
      await deleteNoteFromStorage(item.id);
      if (userRef.current) {
        try {
          await deleteNoteFromFirestore(userRef.current.uid, item.id);
        } catch (e) {
          // ignore
        }
      }
    }
    setNotes((prev) => prev.filter((n) => !n.deleted));

    if (onToast) {
      onToast({ id: Date.now().toString(), message: 'Trash emptied', type: 'info' });
    }
  }, [notes, onToast]);

  /**
   * Import notes bulk
   */
  const importNotes = useCallback(
    async (imported: Partial<Note>[]) => {
      const created: Note[] = [];
      const now = Date.now();

      for (const item of imported) {
        const content = item.content || '';
        const extracted = extractTitleFromContent(content);
        const newNote: Note = {
          id: 'note-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
          title: item.title || extracted || 'Imported Note',
          content,
          createdAt: now,
          updatedAt: now,
          pinned: false,
          deleted: false,
          tags: extractTagsFromContent(content),
        };
        created.push(newNote);
      }

      await saveNotesToStorageBulk(created);
      if (userRef.current) {
        await saveNotesToFirestoreBulk(userRef.current.uid, created);
      }

      setNotes((prev) => [...created, ...prev]);
      if (created.length > 0) {
        setActiveNoteId(created[0].id);
      }

      if (onToast) {
        onToast({
          id: Date.now().toString(),
          message: `Imported ${created.length} note${created.length === 1 ? '' : 's'}`,
          type: 'success',
        });
      }
    },
    [onToast]
  );

  /**
   * All unique tags across non-deleted notes
   */
  const allTags = Array.from(
    new Set(
      notes
        .filter((n) => !n.deleted)
        .flatMap((n) => n.tags || [])
    )
  ).sort();

  /**
   * Filtered & sorted notes
   */
  const filteredNotes = notes.filter((note) => {
    if (filter === 'trash') {
      if (!note.deleted) return false;
    } else {
      if (note.deleted) return false;
    }

    if (filter === 'pinned') {
      if (!note.pinned) return false;
    } else if (typeof filter === 'object' && 'tag' in filter) {
      if (!note.tags.includes(filter.tag)) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = note.title.toLowerCase().includes(q);
      const matchContent = note.content.toLowerCase().includes(q);
      const matchTag = note.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchContent && !matchTag) return false;
    }

    return true;
  });

  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return b.updatedAt - a.updatedAt;
  });

  return {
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
  };
}
