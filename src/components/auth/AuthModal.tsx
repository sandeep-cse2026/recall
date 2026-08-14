import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, AlertCircle, Sparkles } from 'lucide-react';
import { useFirebaseAuth } from '../../hooks/useAuth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, isGuest } = useFirebaseAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Google sign-in failed. Please try again.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }
        await signUpWithEmail(email, password, displayName);
      }
      onClose();
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Authentication failed. Please check credentials.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-md bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e7e5e4] dark:border-[#262626]">
          <div className="flex items-center space-x-2">
            <span className="text-lg">◒</span>
            <h2 className="text-base font-semibold text-[#1c1917] dark:text-[#fafaf9]">
              {mode === 'signin' ? 'Sign in to Notes' : 'Create an Account'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-[#78716c] dark:text-[#a8a29e] leading-relaxed">
            Sync your notes seamlessly to Google Cloud Firestore and access them anywhere on any device.
          </p>

          {error && (
            <div className="flex items-start space-x-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Google Sign-In button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2.5 py-2.5 px-4 bg-white dark:bg-[#262626] border border-[#d6d3d1] dark:border-[#3f3f46] hover:bg-[#fafaf9] dark:hover:bg-[#333] rounded-lg text-sm font-medium text-[#1c1917] dark:text-[#fafaf9] shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center my-3">
            <div className="flex-1 h-px bg-[#e7e5e4] dark:border-[#262626]" />
            <span className="px-3 text-[11px] uppercase tracking-wider text-[#a8a29e] dark:text-[#78716c] font-semibold">
              or
            </span>
            <div className="flex-1 h-px bg-[#e7e5e4] dark:border-[#262626]" />
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#78716c] dark:text-[#a8a29e] mb-1">
                  Name (optional)
                </label>
                <div className="relative">
                  <UserIcon className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#a8a29e]" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full bg-[#f5f5f4] dark:bg-[#262626] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-lg py-2 pl-9 pr-3 text-xs text-[#1c1917] dark:text-[#fafaf9] placeholder-[#a8a29e] focus:outline-none focus:ring-1 focus:ring-[#1c1917] dark:focus:ring-[#fafaf9]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#78716c] dark:text-[#a8a29e] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#a8a29e]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="writer@domain.com"
                  className="w-full bg-[#f5f5f4] dark:bg-[#262626] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-lg py-2 pl-9 pr-3 text-xs text-[#1c1917] dark:text-[#fafaf9] placeholder-[#a8a29e] focus:outline-none focus:ring-1 focus:ring-[#1c1917] dark:focus:ring-[#fafaf9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#78716c] dark:text-[#a8a29e] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#a8a29e]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#f5f5f4] dark:bg-[#262626] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-lg py-2 pl-9 pr-3 text-xs text-[#1c1917] dark:text-[#fafaf9] placeholder-[#a8a29e] focus:outline-none focus:ring-1 focus:ring-[#1c1917] dark:focus:ring-[#fafaf9]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 bg-[#1c1917] dark:bg-[#fafaf9] text-white dark:text-[#1c1917] hover:bg-[#333] dark:hover:bg-[#e7e5e4] rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50 mt-1"
            >
              {loading
                ? 'Connecting...'
                : mode === 'signin'
                ? 'Sign In with Email'
                : 'Create Account'}
            </button>
          </form>

          {/* Toggle between Sign In & Sign Up */}
          <div className="pt-2 text-center text-xs text-[#78716c] dark:text-[#a8a29e]">
            {mode === 'signin' ? (
              <span>
                Don't have an account yet?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className="font-semibold text-[#1c1917] dark:text-[#fafaf9] hover:underline"
                >
                  Create one
                </button>
              </span>
            ) : (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className="font-semibold text-[#1c1917] dark:text-[#fafaf9] hover:underline"
                >
                  Sign In
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
