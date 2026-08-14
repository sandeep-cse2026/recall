import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  Firestore,
} from 'firebase/firestore';
import { Note } from '../types/note';

// firebase config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_MEASUREMENT_ID,
  firestoreDatabaseId: import.meta.env.VITE_FIRESTORE_DATABASE_ID,
};

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);

// Use custom firestoreDatabaseId if configured in project
export const db: Firestore = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// export const db: Firestore = getFirestore(app, "default")

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Sign In with Google popup
 */
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  await syncUserProfile(user);
  return user;
}

/**
 * Sign In as Guest (Anonymous)
 */
export async function signInGuest(): Promise<User> {
  const result = await signInAnonymously(auth);
  const user = result.user;
  await syncUserProfile(user);
  return user;
}

/**
 * Sign in with Email / Password
 */
export async function signInEmail(email: string, pass: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email, pass);
  const user = result.user;
  await syncUserProfile(user);
  return user;
}

/**
 * Sign up with Email / Password & optional Display Name
 */
export async function signUpEmail(email: string, pass: string, name?: string): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email, pass);
  const user = result.user;
  if (name && name.trim()) {
    await updateProfile(user, { displayName: name.trim() });
  }
  await syncUserProfile(user);
  return user;
}

/**
 * Log out
 */
export async function logOut(): Promise<void> {
  await signOut(auth);
}

/**
 * Keep user profile document updated in Firestore
 */
export async function syncUserProfile(user: User): Promise<void> {
  if (!user) return;
  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    const now = new Date().toISOString();

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        id: user.uid,
        email: user.email || 'guest@anonymous.local',
        displayName: user.displayName || (user.isAnonymous ? 'Guest Writer' : 'Writer'),
        photoURL: user.photoURL || '',
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await setDoc(
        userRef,
        {
          email: user.email || 'guest@anonymous.local',
          displayName: user.displayName || (user.isAnonymous ? 'Guest Writer' : 'Writer'),
          photoURL: user.photoURL || '',
          updatedAt: now,
        },
        { merge: true }
      );
    }
  } catch (err) {
    console.warn('Could not sync user profile in Firestore:', err);
  }
}

/**
 * Subscribe to realtime user notes in Firestore
 */
export function subscribeToUserNotes(
  userId: string,
  onNotes: (notes: Note[]) => void,
  onError?: (err: Error) => void
): () => void {
  const notesCol = collection(db, 'users', userId, 'notes');

  const unsubscribe = onSnapshot(
    notesCol,
    (snapshot) => {
      const notesList: Note[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        notesList.push({
          id: docSnap.id,
          title: data.title || 'Untitled Note',
          content: data.content || '',
          pinned: Boolean(data.pinned),
          deleted: Boolean(data.deleted),
          tags: Array.isArray(data.tags) ? data.tags : [],
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
          shared: Boolean(data.shared),
        });
      });
      onNotes(notesList);
    },
    (err) => {
      console.error('Firestore onSnapshot notes error:', err);
      if (onError) onError(err);
    }
  );

  return unsubscribe;
}

/**
 * Save single note to Firestore
 */
export async function saveNoteToFirestore(userId: string, note: Note): Promise<void> {
  const noteRef = doc(db, 'users', userId, 'notes', note.id);
  await setDoc(
    noteRef,
    {
      id: note.id,
      title: note.title,
      content: note.content,
      pinned: note.pinned,
      deleted: note.deleted,
      tags: note.tags || [],
      createdAt: note.createdAt || Date.now(),
      updatedAt: note.updatedAt || Date.now(),
      shared: Boolean(note.shared),
    },
    { merge: true }
  );
}

/**
 * Bulk save notes to Firestore
 */
export async function saveNotesToFirestoreBulk(userId: string, notes: Note[]): Promise<void> {
  if (notes.length === 0) return;
  const batch = writeBatch(db);
  for (const note of notes) {
    const noteRef = doc(db, 'users', userId, 'notes', note.id);
    batch.set(
      noteRef,
      {
        id: note.id,
        title: note.title,
        content: note.content,
        pinned: note.pinned,
        deleted: note.deleted,
        tags: note.tags || [],
        createdAt: note.createdAt || Date.now(),
        updatedAt: note.updatedAt || Date.now(),
        shared: Boolean(note.shared),
      },
      { merge: true }
    );
  }
  await batch.commit();
}

/**
 * Delete note permanently from Firestore
 */
export async function deleteNoteFromFirestore(userId: string, noteId: string): Promise<void> {
  const noteRef = doc(db, 'users', userId, 'notes', noteId);
  await deleteDoc(noteRef);
}

/**
 * Fetch a single note for the public read-only share page.
 * Relies on Firestore security rules to reject the read unless the
 * note document has `shared: true` — returns null for missing,
 * unshared, or permission-denied cases rather than throwing.
 */
export async function getSharedNote(userId: string, noteId: string): Promise<Note | null> {
  try {
    const noteRef = doc(db, 'users', userId, 'notes', noteId);
    const snap = await getDoc(noteRef);
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data.shared || data.deleted) return null;
    return {
      id: snap.id,
      title: data.title || 'Untitled Note',
      content: data.content || '',
      pinned: Boolean(data.pinned),
      deleted: Boolean(data.deleted),
      tags: Array.isArray(data.tags) ? data.tags : [],
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
      shared: true,
    };
  } catch (err) {
    console.warn('Could not load shared note:', err);
    return null;
  }
}
