import React, { useState } from 'react';
import { Check, X, ArrowDown, Sparkles, Copy, RefreshCw, Layers } from 'lucide-react';

interface AISuggestionDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalText: string;
  suggestedText: string;
  actionTitle: string;
  onAccept: (text: string) => void;
  onInsertBelow: (text: string) => void;
  onRegenerate?: () => void;
  loading?: boolean;
}

export const AISuggestionDiffModal: React.FC<AISuggestionDiffModalProps> = ({
  isOpen,
  onClose,
  originalText,
  suggestedText,
  actionTitle,
  onAccept,
  onInsertBelow,
  onRegenerate,
  loading = false,
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'suggestion'>('split');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const originalWords = originalText.trim().split(/\s+/).filter(Boolean).length;
  const suggestedWords = suggestedText.trim().split(/\s+/).filter(Boolean).length;
  const wordDiff = suggestedWords - originalWords;

  const handleCopy = () => {
    navigator.clipboard.writeText(suggestedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100">
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85dvh] text-[#1c1917] dark:text-[#fafaf9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0 bg-[#fafaf9] dark:bg-[#202023]">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <span>AI Suggestion</span>
                <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                  {actionTitle}
                </span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View toggle */}
            <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs text-[#78716c] dark:text-[#a8a29e]">
              <button
                onClick={() => setViewMode('split')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  viewMode === 'split' ? 'bg-white dark:bg-[#27272a] text-[#1c1917] dark:text-[#fafaf9] shadow-2xs font-medium' : ''
                }`}
              >
                Side-by-Side
              </button>
              <button
                onClick={() => setViewMode('suggestion')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  viewMode === 'suggestion' ? 'bg-white dark:bg-[#27272a] text-[#1c1917] dark:text-[#fafaf9] shadow-2xs font-medium' : ''
                }`}
              >
                Preview Only
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {viewMode === 'split' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Original */}
              <div className="flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-4">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  <span>Original Text</span>
                  <span className="font-mono text-[11px]">{originalWords} words</span>
                </div>
                <div className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed flex-1">
                  {originalText}
                </div>
              </div>

              {/* Suggestion */}
              <div className="flex flex-col rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/20 p-4">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-emerald-200 dark:border-emerald-900/50 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Suggestion
                  </span>
                  <span className="font-mono text-[11px]">
                    {suggestedWords} words ({wordDiff >= 0 ? `+${wordDiff}` : wordDiff})
                  </span>
                </div>
                <div className="text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap font-sans leading-relaxed flex-1">
                  {suggestedText}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/20 p-5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-emerald-200 dark:border-emerald-900/50 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> AI Output Preview
                </span>
                <span className="font-mono text-[11px]">{suggestedWords} words</span>
              </div>
              <div className="text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap font-sans leading-relaxed">
                {suggestedText}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-[#f5f5f4] dark:bg-[#202023] border-t border-[#e7e5e4] dark:border-[#262626] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                disabled={loading}
                className="min-h-[32px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#78716c] dark:text-[#a8a29e] hover:bg-zinc-200 dark:hover:bg-[#27272a] transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Regenerate</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[32px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#78716c] dark:text-[#a8a29e] hover:bg-zinc-200 dark:hover:bg-[#27272a] transition-colors flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onInsertBelow(suggestedText);
                onClose();
              }}
              className="min-h-[34px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#27272a] hover:bg-zinc-100 dark:hover:bg-[#3f3f46] text-[#1c1917] dark:text-[#fafaf9] text-xs font-medium flex items-center gap-1.5 border border-[#e7e5e4] dark:border-[#3f3f46] transition-colors shadow-2xs"
            >
              <ArrowDown className="w-3.5 h-3.5" />
              <span>Insert Below</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onAccept(suggestedText);
                onClose();
              }}
              className="min-h-[34px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Replace Selection</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
