import React, { useState } from 'react';
import { X, Copy, Check, Globe, Loader2 } from 'lucide-react';
import { Note } from '../../types/note';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  note: Note | null;
  userId: string | null;
  onToggleShare: (id: string) => Promise<Note | undefined>;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, note, userId, onToggleShare }) => {
  const [toggling, setToggling] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen || !note) return null;

  const shareUrl = userId ? `${window.location.origin}/share/${userId}/${note.id}` : '';

  const handleToggle = async () => {
    if (!userId) return;
    setToggling(true);
    await onToggleShare(note.id);
    setToggling(false);
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden text-[#1c1917] dark:text-[#fafaf9] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0">
          <div>
            <h2 className="text-base font-semibold">Share Note</h2>
            <p className="text-xs text-[#78716c] dark:text-[#a8a29e] truncate max-w-[280px]">{note.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Globe className="w-4 h-4 mt-0.5 text-[#78716c] dark:text-[#a8a29e] shrink-0" />
              <div>
                <p className="text-sm font-medium">Public read-only link</p>
                <p className="text-xs text-[#78716c] dark:text-[#a8a29e] leading-relaxed">
                  Anyone with the link can view a rendered preview of this note. They can't edit it or see your
                  other notes.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(note.shared)}
              onClick={handleToggle}
              disabled={toggling || !userId}
              className={`relative shrink-0 w-10 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                note.shared ? 'bg-emerald-600' : 'bg-zinc-300 dark:bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform flex items-center justify-center ${
                  note.shared ? 'translate-x-4' : 'translate-x-0'
                }`}
              >
                {toggling && <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />}
              </span>
            </button>
          </div>

          {note.shared && (
            <div className="flex items-center gap-2 animate-in fade-in duration-150">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 bg-zinc-100 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-xl text-xs outline-none text-zinc-700 dark:text-zinc-300 font-mono truncate"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="p-3.5 bg-[#f5f5f4] dark:bg-[#262626]/50 border-t border-[#e7e5e4] dark:border-[#262626] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 bg-[#1c1917] hover:bg-[#333] dark:bg-[#fafaf9] dark:hover:bg-[#e7e5e4] text-white dark:text-[#1c1917] rounded-xl font-semibold text-xs transition-colors shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
