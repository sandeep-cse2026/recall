import { useState, useEffect, createContext, useContext } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, syncUserProfile } from '../lib/firebase';

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  signInWithGoogle: () => Promise<User>;
  signInGuest: () => Promise<User>;
  signInWithEmail: (email: string, pass: string) => Promise<User>;
  signUpWithEmail: (email: string, pass: string, name?: string) => Promise<User>;
  logout: () => Promise<void>;
}

export function useFirebaseAuth(): AuthContextType {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        await syncUserProfile(currentUser);
        setLoading(false);
      } else {
        // Auto sign-in as guest so user has immediate cloud-ready session
        try {
          const res = await signInAnonymously(auth);
          setUser(res.user);
          await syncUserProfile(res.user);
        } catch (e) {
          console.warn('Anonymous auth initialization:', e);
          setUser(null);
        } finally {
          setLoading(false);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const loginGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);
    setUser(res.user);
    await syncUserProfile(res.user);
    return res.user;
  };

  const loginGuest = async () => {
    const res = await signInAnonymously(auth);
    setUser(res.user);
    await syncUserProfile(res.user);
    return res.user;
  };

  const loginEmail = async (email: string, pass: string) => {
    const res = await signInWithEmailAndPassword(auth, email, pass);
    setUser(res.user);
    await syncUserProfile(res.user);
    return res.user;
  };

  const registerEmail = async (email: string, pass: string, name?: string) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (name && name.trim()) {
      await updateProfile(res.user, { displayName: name.trim() });
    }
    setUser(res.user);
    await syncUserProfile(res.user);
    return res.user;
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  return {
    user,
    loading,
    isGuest: Boolean(user?.isAnonymous),
    signInWithGoogle: loginGoogle,
    signInGuest: loginGuest,
    signInWithEmail: loginEmail,
    signUpWithEmail: registerEmail,
    logout: handleLogout,
  };
}
