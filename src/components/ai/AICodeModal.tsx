import React, { useState, useEffect } from 'react';
import { X, Sparkles, Copy, Check, Terminal, Bug, Wrench, FileText, CheckSquare, Loader2 } from 'lucide-react';
import { aiClient } from '../../lib/aiClient';
import ReactMarkdown from 'react-markdown';

interface AICodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  code: string;
  language: string;
  initialAction?: 'explain' | 'debug' | 'refactor' | 'document' | 'tests';
}

export const AICodeModal: React.FC<AICodeModalProps> = ({
  isOpen,
  onClose,
  code,
  language,
  initialAction = 'explain',
}) => {
  const [activeTab, setActiveTab] = useState<'explain' | 'debug' | 'refactor' | 'document' | 'tests'>(initialAction);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialAction);
      runAction(initialAction);
    } else {
      setResult('');
      setError(null);
    }
  }, [isOpen, initialAction, code]);

  const runAction = async (action: 'explain' | 'debug' | 'refactor' | 'document' | 'tests') => {
    setActiveTab(action);
    setLoading(true);
    setError(null);
    setResult('');
    try {
      const res = await aiClient.streamCodeAssist(code, language, action, undefined, (delta) =>
        setResult((prev) => prev + delta)
      );
      setResult(res.result);
    } catch (err: any) {
      console.error('Code action error:', err);
      setError(err.message || 'AI request failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tabs = [
    { id: 'explain', label: 'Explain', icon: Terminal },
    { id: 'debug', label: 'Debug & Fix', icon: Bug },
    { id: 'refactor', label: 'Refactor', icon: Wrench },
    { id: 'document', label: 'Docs', icon: FileText },
    { id: 'tests', label: 'Unit Tests', icon: CheckSquare },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100">
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85dvh] text-[#1c1917] dark:text-[#fafaf9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0 bg-[#fafaf9] dark:bg-[#202023]">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">AI Code Assistant</h2>
              <p className="text-[11px] text-[#a8a29e] dark:text-[#78716c] font-mono uppercase">{language || 'Code'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Pills */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[#e7e5e4] dark:border-[#262626] overflow-x-auto shrink-0 bg-[#f5f5f4]/50 dark:bg-[#18181b]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => runAction(tab.id)}
                disabled={loading}
                className={`min-h-[32px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] shadow-xs'
                    : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-zinc-200 dark:hover:bg-[#27272a]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="p-5 overflow-y-auto flex-1 text-sm space-y-4">
          {loading && !result ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3 text-center">
              <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
              <p className="text-xs text-[#78716c] dark:text-[#a8a29e]">
                Analyzing code with Gemini...
              </p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 text-xs border border-red-200 dark:border-red-900/50">
              <p className="font-semibold mb-1">Error</p>
              <p>{error}</p>
            </div>
          ) : result ? (
            <div className="markdown-body prose prose-sm dark:prose-invert max-w-none text-xs sm:text-sm">
              <ReactMarkdown>{result}</ReactMarkdown>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#f5f5f4] dark:bg-[#202023] border-t border-[#e7e5e4] dark:border-[#262626] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#a8a29e]">Powered by Gemini 3.7</span>
          {result && !loading && (
            <button
              onClick={handleCopy}
              className="min-h-[34px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#27272a] hover:bg-zinc-100 dark:hover:bg-[#3f3f46] text-[#1c1917] dark:text-[#fafaf9] text-xs font-semibold flex items-center gap-1.5 border border-[#e7e5e4] dark:border-[#3f3f46] transition-colors shadow-2xs"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Result</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
