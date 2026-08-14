import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Wand2,
  CheckCheck,
  Minimize2,
  Maximize2,
  Languages,
  ArrowRight,
  Send,
  HelpCircle,
  Loader2,
  ListTodo,
} from 'lucide-react';
import { aiClient } from '../../lib/aiClient';

interface AIFloatingToolbarProps {
  selectedText: string;
  noteContext?: string;
  onOpenSuggestion: (actionTitle: string, original: string, suggested: string) => void;
  onClose: () => void;
  position?: { top: number; left: number };
}

export const AIFloatingToolbar: React.FC<AIFloatingToolbarProps> = ({
  selectedText,
  noteContext,
  onOpenSuggestion,
  onClose,
  position,
}) => {
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPromptInput, setShowPromptInput] = useState(false);
  const [showTranslateList, setShowTranslateList] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showPromptInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showPromptInput]);

  if (!selectedText || !selectedText.trim()) return null;

  const handleAction = async (
    action: 'rewrite' | 'fix_grammar' | 'make_concise' | 'make_professional' | 'simplify' | 'expand' | 'translate' | 'custom',
    instruction?: string,
    actionTitle?: string
  ) => {
    setLoading(true);
    try {
      const res = await aiClient.transform({
        action,
        text: selectedText,
        context: noteContext,
        instruction,
        customPrompt: action === 'custom' ? customPrompt : undefined,
      });

      onOpenSuggestion(actionTitle || action, selectedText, res.result);
      onClose();
    } catch (err: any) {
      console.error('Floating AI action error:', err);
      alert(err.message || 'AI request failed');
    } finally {
      setLoading(false);
    }
  };

  const languages = ['Spanish', 'French', 'German', 'Hindi', 'Japanese', 'Chinese', 'Portuguese'];

  return (
    <div
      className="fixed z-40 animate-in fade-in zoom-in-95 duration-150"
      style={
        position
          ? {
              top: `${Math.min(position.top + 8, window.innerHeight - 120)}px`,
              left: `${Math.min(Math.max(16, position.left), window.innerWidth - 340)}px`,
            }
          : { bottom: '24px', right: '24px' }
      }
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-md border border-[#e5e5e5] dark:border-[#27272a] rounded-2xl shadow-xl p-1.5 flex flex-col gap-1 text-[#1c1917] dark:text-[#fafaf9] max-w-[92vw] sm:max-w-md">
        {/* Quick Actions Row */}
        {!showPromptInput && !showTranslateList ? (
          <div className="flex items-center gap-1 overflow-x-auto py-0.5 px-1 scrollbar-none">
            {/* Ask AI / Custom */}
            <button
              type="button"
              onClick={() => setShowPromptInput(true)}
              className="min-h-[30px] px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 shadow-2xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI...</span>
            </button>

            {/* Improve / Rewrite */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleAction('rewrite', undefined, 'Improve Writing')}
              className="min-h-[30px] px-2.5 py-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-medium flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              title="Improve clarity & flow"
            >
              <Wand2 className="w-3 h-3 text-emerald-500" />
              <span>Rewrite</span>
            </button>

            {/* Fix Grammar */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleAction('fix_grammar', undefined, 'Fix Grammar')}
              className="min-h-[30px] px-2.5 py-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-medium flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              title="Fix grammar, spelling & punctuation"
            >
              <CheckCheck className="w-3 h-3 text-blue-500" />
              <span>Fix</span>
            </button>

            {/* Make Concise */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleAction('make_concise', undefined, 'Make Concise')}
              className="min-h-[30px] px-2.5 py-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-medium flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              title="Shorten and make punchy"
            >
              <Minimize2 className="w-3 h-3 text-amber-500" />
              <span>Concise</span>
            </button>

            {/* Simplify */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleAction('simplify', undefined, 'Simplify')}
              className="min-h-[30px] px-2.5 py-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-medium flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              title="Explain like I'm 5"
            >
              <HelpCircle className="w-3 h-3 text-purple-500" />
              <span>Simplify</span>
            </button>

            {/* Translate dropdown */}
            <button
              type="button"
              disabled={loading}
              onClick={() => setShowTranslateList(true)}
              className="min-h-[30px] px-2.5 py-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-medium flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
            >
              <Languages className="w-3 h-3 text-rose-500" />
              <span>Translate</span>
            </button>
          </div>
        ) : showTranslateList ? (
          <div className="flex items-center gap-1.5 p-1">
            <span className="text-xs font-semibold text-zinc-500 px-1">To:</span>
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              {languages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  disabled={loading}
                  onClick={() => handleAction('translate', lang, `Translate to ${lang}`)}
                  className="min-h-[28px] px-2 py-0.5 rounded-lg text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium whitespace-nowrap cursor-pointer"
                >
                  {lang}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowTranslateList(false)}
              className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 px-1.5"
            >
              Back
            </button>
          </div>
        ) : (
          /* Custom AI Prompt Input */
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (customPrompt.trim()) {
                handleAction('custom', undefined, customPrompt);
              }
            }}
            className="flex items-center gap-2 p-1 w-full"
          >
            <Sparkles className="w-4 h-4 text-emerald-500 shrink-0 ml-1" />
            <input
              ref={inputRef}
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Ask AI to transform or explain..."
              className="flex-1 bg-transparent text-xs outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-zinc-900 dark:text-zinc-100 min-w-[200px]"
            />
            {loading ? (
              <Loader2 className="w-4 h-4 text-emerald-500 animate-spin mr-1" />
            ) : (
              <button
                type="submit"
                disabled={!customPrompt.trim()}
                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowPromptInput(false)}
              className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 px-1"
            >
              Cancel
            </button>
          </form>
        )}

        {loading && (
          <div className="px-2 py-1 flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900 rounded-lg">
            <Loader2 className="w-3 h-3 text-emerald-500 animate-spin" />
            <span>Thinking with Gemini...</span>
          </div>
        )}
      </div>
    </div>
  );
};
