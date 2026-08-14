import { Note, Settings } from '../types/note';
import { getSeedNotes, extractTagsFromContent } from './markdown';

const DB_NAME = 'NotesAppDB';
const DB_VERSION = 1;
const STORE_NOTES = 'notes';
const STORE_SETTINGS = 'settings';
const SETTINGS_KEY = 'user_settings';

export const DEFAULT_AI_SETTINGS: Settings['ai'] = {
  providerName: 'nvidia',
  baseUrl: 'https://integrate.api.nvidia.com/v1',
  apiKey: '',
  chatModel: 'meta/llama-3.3-70b-instruct',
  fastModel: 'meta/llama-3.1-8b-instruct',
  codeModel: 'qwen/qwen2.5-coder-32b-instruct',
  embeddingModel: 'nvidia/nv-embedqa-e5-v5',
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  viewMode: 'split',
  fontSize: 16,
  lineHeight: 1.6,
  fontFamily: 'sans',
  wordWrap: true,
  showLineNumbers: false,
  syncScroll: true,
  autoSave: true,
  confirmDelete: true,
  editorWidthPercent: 50,
  ai: DEFAULT_AI_SETTINGS,
};

/**
 * Open IndexedDB database connection.
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        const noteStore = db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
        noteStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        noteStore.createIndex('deleted', 'deleted', { unique: false });
        noteStore.createIndex('pinned', 'pinned', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Get all notes from IndexedDB with fallback to localStorage if needed.
 */
export async function getAllNotesFromStorage(): Promise<Note[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readonly');
      const store = tx.objectStore(STORE_NOTES);
      const request = store.getAll();

      request.onsuccess = () => {
        let notes = request.result as Note[];
        if (!notes || notes.length === 0) {
          // Check if seeded before
          const seeded = localStorage.getItem('notes_seeded');
          if (!seeded) {
            const seed = getSeedNotes();
            saveNotesToStorageBulk(seed).then(() => {
              localStorage.setItem('notes_seeded', 'true');
              resolve(seed);
            });
            return;
          }
        }
        // Ensure tags are parsed
        notes = notes.map((n) => ({
          ...n,
          tags: extractTagsFromContent(n.content, n.tags || []),
        }));
        resolve(notes);
      };

      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('IndexedDB failed, falling back to LocalStorage:', err);
    const raw = localStorage.getItem('notes_fallback');
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {
        // invalid JSON
      }
    }
    const seeds = getSeedNotes();
    localStorage.setItem('notes_fallback', JSON.stringify(seeds));
    return seeds;
  }
}

/**
 * Save or update a single note.
 */
export async function saveNoteToStorage(note: Note): Promise<void> {
  const updatedNote: Note = {
    ...note,
    updatedAt: Date.now(),
    tags: extractTagsFromContent(note.content, note.tags || []),
  };

  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readwrite');
      const store = tx.objectStore(STORE_NOTES);
      const request = store.put(updatedNote);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    const notes = await getAllNotesFromStorage();
    const idx = notes.findIndex((n) => n.id === updatedNote.id);
    if (idx >= 0) {
      notes[idx] = updatedNote;
    } else {
      notes.push(updatedNote);
    }
    localStorage.setItem('notes_fallback', JSON.stringify(notes));
  }
}

/**
 * Bulk save notes.
 */
export async function saveNotesToStorageBulk(notes: Note[]): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readwrite');
      const store = tx.objectStore(STORE_NOTES);
      notes.forEach((n) => store.put(n));

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    localStorage.setItem('notes_fallback', JSON.stringify(notes));
  }
}

/**
 * Permanently delete a note by ID.
 */
export async function deleteNoteFromStorage(id: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readwrite');
      const store = tx.objectStore(STORE_NOTES);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    const notes = await getAllNotesFromStorage();
    const filtered = notes.filter((n) => n.id !== id);
    localStorage.setItem('notes_fallback', JSON.stringify(filtered));
  }
}

/**
 * Get user settings.
 */
export async function getSettingsFromStorage(): Promise<Settings> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const store = tx.objectStore(STORE_SETTINGS);
      const request = store.get(SETTINGS_KEY);

      request.onsuccess = () => {
        if (request.result) {
          resolve({
            ...DEFAULT_SETTINGS,
            ...request.result,
            ai: {
              ...DEFAULT_AI_SETTINGS,
              ...(request.result.ai || {}),
            },
          });
        } else {
          resolve(DEFAULT_SETTINGS);
        }
      };

      request.onerror = () => resolve(DEFAULT_SETTINGS);
    });
  } catch (err) {
    const raw = localStorage.getItem('notes_settings');
    if (raw) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      } catch (e) {
        // ignore
      }
    }
    return DEFAULT_SETTINGS;
  }
}

/**
 * Save user settings.
 */
export async function saveSettingsToStorage(settings: Settings): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      const store = tx.objectStore(STORE_SETTINGS);
      const request = store.put(settings, SETTINGS_KEY);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    localStorage.setItem('notes_settings', JSON.stringify(settings));
  }
}
