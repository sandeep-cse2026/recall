import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, Tag, Heading, Bookmark, FileText, Loader2, Plus } from 'lucide-react';
import { aiClient, AIMetadataResult } from '../../lib/aiClient';

interface AISmartMetadataModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTitle: string;
  currentTags: string[];
  content: string;
  onApplyTitle: (title: string) => void;
  onApplyTags: (tags: string[]) => void;
}

export const AISmartMetadataModal: React.FC<AISmartMetadataModalProps> = ({
  isOpen,
  onClose,
  currentTitle,
  currentTags,
  content,
  onApplyTitle,
  onApplyTags,
}) => {
  const [data, setData] = useState<AIMetadataResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [appliedTitle, setAppliedTitle] = useState(false);

  useEffect(() => {
    if (isOpen && content.trim()) {
      generate();
    } else {
      setData(null);
      setError(null);
      setAppliedTitle(false);
    }
  }, [isOpen, content]);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await aiClient.generateMetadata(content, currentTitle);
      setData(res);
      // Pre-select tags not already in currentTags
      setSelectedTags(res.suggestedTags || []);
    } catch (err: any) {
      console.error('Metadata error:', err);
      setError(err.message || 'Failed to generate metadata');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleApplyAllTags = () => {
    const combined = Array.from(new Set([...currentTags, ...selectedTags]));
    onApplyTags(combined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100">
      <div
        className="w-full max-w-lg bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85dvh] text-[#1c1917] dark:text-[#fafaf9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0 bg-[#fafaf9] dark:bg-[#202023]">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Smart Note Metadata</h2>
              <p className="text-[11px] text-[#a8a29e]">Auto title, tags & category</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3 text-center">
              <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
              <p className="text-xs text-[#78716c] dark:text-[#a8a29e]">
                Extracting metadata with Gemini...
              </p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 text-xs border border-red-200 dark:border-red-900/50">
              <p className="font-semibold mb-1">Error</p>
              <p>{error}</p>
            </div>
          ) : data ? (
            <div className="space-y-4">
              {/* TLDR Summary */}
              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                  1-Line TL;DR
                </span>
                <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed italic">
                  "{data.oneLineSummary}"
                </p>
              </div>

              {/* Title Suggestion */}
              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                    <Heading className="w-3.5 h-3.5" /> Suggested Title
                  </span>
                  <button
                    onClick={() => {
                      onApplyTitle(data.suggestedTitle);
                      setAppliedTitle(true);
                    }}
                    disabled={appliedTitle}
                    className="min-h-[28px] px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 bg-amber-500 hover:bg-amber-600 disabled:bg-emerald-600 text-white transition-colors cursor-pointer"
                  >
                    {appliedTitle ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Applied</span>
                      </>
                    ) : (
                      <>
                        <span>Use Title</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {data.suggestedTitle}
                </p>
              </div>

              {/* Category & Tags Suggestion */}
              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                    <Tag className="w-3.5 h-3.5" /> Suggested Tags ({selectedTags.length})
                  </span>
                  <button
                    onClick={handleApplyAllTags}
                    className="min-h-[28px] px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Selected Tags</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {data.suggestedTags?.map((tag) => {
                    const isSelected = selectedTags.includes(tag);
                    const isAlreadyAdded = currentTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer border ${
                          isAlreadyAdded
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                            : isSelected
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:border-amber-400'
                        }`}
                      >
                        #{tag} {isAlreadyAdded && '✓'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#f5f5f4] dark:bg-[#202023] border-t border-[#e7e5e4] dark:border-[#262626] flex items-center justify-between shrink-0">
          <button
            onClick={generate}
            disabled={loading}
            className="text-xs text-[#78716c] dark:text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] transition-colors"
          >
            Regenerate
          </button>
          <button
            onClick={onClose}
            className="min-h-[32px] px-4 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
