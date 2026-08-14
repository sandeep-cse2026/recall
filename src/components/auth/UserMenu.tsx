import React, { useState, useRef, useEffect } from 'react';
import { User, LogOut, Cloud, CloudCheck, CloudOff, LogIn, Sparkles } from 'lucide-react';
import { useFirebaseAuth } from '../../hooks/useAuth';

interface UserMenuProps {
  onOpenAuthModal: () => void;
  saveStatus: 'saved' | 'saving' | 'unsaved';
}

export const UserMenu: React.FC<UserMenuProps> = ({ onOpenAuthModal, saveStatus }) => {
  const { user, isGuest, logout } = useFirebaseAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getInitials = () => {
    if (user?.displayName) {
      return user.displayName.charAt(0).toUpperCase();
    }
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'G';
  };

  return (
    <div className="relative" ref={menuRef}>
      {isGuest || !user ? (
        <button
          onClick={onOpenAuthModal}
          className="flex items-center space-x-1.5 px-2.5 py-1 text-xs font-medium bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] hover:bg-[#333] dark:hover:bg-[#e7e5e4] rounded-md transition-colors shadow-xs cursor-pointer"
          title="Sign in with Google to sync notes to Firestore"
        >
          <Cloud className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Cloud Sync</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center space-x-1.5 p-1 rounded-full hover:bg-[#f5f5f4] dark:hover:bg-[#262626] border border-[#e7e5e4] dark:border-[#3f3f46] transition-colors"
          title={`Signed in as ${user.email || user.displayName || 'User'}`}
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt="Avatar"
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-[#1c1917] dark:bg-[#fafaf9] text-white dark:text-[#1c1917] flex items-center justify-center text-[10px] font-semibold">
              {getInitials()}
            </div>
          )}
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Firestore Connected" />
        </button>
      )}

      {/* Dropdown Menu */}
      {isOpen && user && (
        <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-xl shadow-xl py-2 text-xs font-medium text-[#1c1917] dark:text-[#fafaf9] z-50 animate-in fade-in duration-100">
          {/* User info */}
          <div className="px-3.5 py-2 border-b border-[#e7e5e4] dark:border-[#262626]">
            <p className="font-semibold truncate">
              {user.displayName || (isGuest ? 'Guest Session' : 'Account')}
            </p>
            <p className="text-[11px] text-[#78716c] dark:text-[#a8a29e] truncate mt-0.5">
              {user.email || 'Cloud Firestore Synced'}
            </p>
            <div className="flex items-center space-x-1.5 mt-2 text-[10px] text-emerald-600 dark:text-emerald-400">
              <Cloud className="w-3 h-3" />
              <span>Realtime Cloud Storage Active</span>
            </div>
          </div>

          {isGuest ? (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenAuthModal();
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-[#f5f5f4] dark:hover:bg-[#262626] flex items-center space-x-2 text-[#1c1917] dark:text-[#fafaf9]"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in with Google Account</span>
            </button>
          ) : (
            <button
              onClick={async () => {
                setIsOpen(false);
                await logout();
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 flex items-center space-x-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
