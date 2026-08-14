import React, { useState, useMemo } from 'react';
import { Copy, Check, WrapText, Sparkles } from 'lucide-react';
import { extractTextFromReactNode, getLanguageFromClassName } from '../../lib/codeLanguages';
import { AIMermaidRenderer } from '../ai/AIMermaidRenderer';
import { AICodeModal } from '../ai/AICodeModal';

interface CodeBlockProps {
  children?: React.ReactNode;
  className?: string;
  onCopyCode?: () => void;
  isDark?: boolean;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  children,
  className,
  onCopyCode,
  isDark = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [isWrapped, setIsWrapped] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);

  // Extract pure raw text string from the React children tree for copying / AI
  const rawCode = useMemo(() => {
    const text = extractTextFromReactNode(children);
    return text.replace(/\n$/, '');
  }, [children]);

  // Extract language metadata from className
  const { id: langId, label } = useMemo(() => {
    return getLanguageFromClassName(className);
  }, [className]);

  // If it's a mermaid diagram, render with the visual interactive Mermaid component
  if (langId === 'mermaid' || className?.includes('language-mermaid')) {
    return <AIMermaidRenderer chart={rawCode} isDark={isDark} />;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      if (onCopyCode) onCopyCode();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = rawCode;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      if (onCopyCode) onCopyCode();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <div className="code-block-container my-4 sm:my-6 rounded-xl overflow-hidden border border-[#e5e5e5] dark:border-[#27272a] bg-white dark:bg-[#18181b] shadow-xs text-[#1c1917] dark:text-[#f4f4f5]">
        {/* Code Block Header */}
        <div className="flex items-center justify-between px-3.5 py-2 bg-[#f5f5f4] dark:bg-[#202023] border-b border-[#e5e5e5] dark:border-[#27272a] text-[11px] font-mono select-none">
          <span className="font-semibold tracking-wider text-[#737373] dark:text-[#a1a1aa] uppercase">
            {label}
          </span>
          <div className="flex items-center space-x-1.5">
            {/* AI Assistant for Code */}
            <button
              type="button"
              onClick={() => setIsAIModalOpen(true)}
              className="min-h-[28px] px-2.5 py-1 rounded-md bg-white dark:bg-[#27272a] hover:bg-zinc-100 dark:hover:bg-[#3f3f46] text-emerald-600 dark:text-emerald-400 border border-[#e5e5e5] dark:border-[#3f3f46] text-[11px] font-sans flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
              title="Explain, debug, or refactor code with AI"
              aria-label="AI code options"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="font-medium">AI</span>
            </button>

            {/* Line Wrap Toggle */}
            <button
              type="button"
              onClick={() => setIsWrapped(!isWrapped)}
              className={`min-h-[28px] px-2 py-1 rounded-md text-[11px] font-sans flex items-center gap-1 transition-colors cursor-pointer border ${
                isWrapped
                  ? 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-600'
                  : 'bg-white dark:bg-[#27272a] hover:bg-zinc-100 dark:hover:bg-[#3f3f46] text-[#737373] dark:text-[#a1a1aa] border-[#e5e5e5] dark:border-[#3f3f46]'
              }`}
              title={isWrapped ? 'Disable wrap' : 'Enable wrap'}
              aria-label="Toggle code wrap"
            >
              <WrapText className="w-3 h-3" />
              <span className="hidden sm:inline">{isWrapped ? 'Wrapped' : 'Wrap'}</span>
            </button>

            {/* Copy Code Button */}
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[28px] px-2.5 py-1 rounded-md bg-white dark:bg-[#27272a] hover:bg-zinc-100 dark:hover:bg-[#3f3f46] active:scale-95 text-[#1c1917] dark:text-[#fafaf9] transition-all text-[11px] flex items-center gap-1.5 font-sans cursor-pointer shadow-2xs border border-[#e5e5e5] dark:border-[#3f3f46]"
              title="Copy code to clipboard"
              aria-label="Copy code block"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#737373] dark:text-[#a1a1aa]" />
                  <span className="font-medium">Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Code Block Preformatted Area */}
        <pre
          className={`m-0 p-3.5 sm:p-4 bg-white dark:bg-[#18181b] font-mono text-xs sm:text-[13px] leading-relaxed border-none focus:outline-none ${
            isWrapped ? 'whitespace-pre-wrap break-words' : 'overflow-x-auto whitespace-pre'
          }`}
        >
          <code className={`block ${className || 'hljs'}`}>{children}</code>
        </pre>
      </div>

      <AICodeModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        code={rawCode}
        language={label}
      />
    </>
  );
};
