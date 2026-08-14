import React from 'react';
import { getNoteStats } from '../../lib/markdown';

interface StatusBarProps {
  content: string;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  viewMode: 'editor' | 'split' | 'preview';
}

export const StatusBar: React.FC<StatusBarProps> = ({
  content,
  saveStatus,
}) => {
  const { wordCount, charCount, readingTimeMin } = getNoteStats(content);

  return (
    <footer
      className="bg-[#f5f5f4] dark:bg-[#1c1917] border-t border-[#e7e5e4] dark:border-[#262626] px-4 sm:px-6 flex items-center justify-between text-[10px] sm:text-[11px] text-[#a8a29e] dark:text-[#78716c] font-medium uppercase tracking-wider select-none shrink-0 z-10 h-7 sm:h-8"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
        <span className="font-semibold text-[#78716c] dark:text-[#a8a29e]">Markdown</span>
        <span className="hidden xs:inline">
          {wordCount.toLocaleString()} {wordCount === 1 ? 'Word' : 'Words'}
        </span>
        <span className="hidden sm:inline">
          {charCount.toLocaleString()} {charCount === 1 ? 'Char' : 'Chars'}
        </span>
        <span className="hidden md:inline">
          {readingTimeMin}m read
        </span>
      </div>

      <div className="flex items-center space-x-3 sm:space-x-4 shrink-0">
        <span className="flex items-center space-x-1.5">
          <span
            className={`w-2 h-2 rounded-full ${
              saveStatus === 'saved'
                ? 'bg-emerald-500'
                : saveStatus === 'saving'
                ? 'bg-amber-500 animate-pulse'
                : 'bg-zinc-400'
            }`}
          />
          <span className="normal-case sm:uppercase">
            {saveStatus === 'saved' && 'Synced'}
            {saveStatus === 'saving' && 'Syncing...'}
            {saveStatus === 'unsaved' && 'Unsaved'}
          </span>
        </span>
      </div>
    </footer>
  );
};
