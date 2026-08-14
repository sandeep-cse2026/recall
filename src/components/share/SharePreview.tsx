import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { Copy, Check, Lock, FileWarning } from 'lucide-react';
import { getSharedNote } from '../../lib/firebase';
import { Note } from '../../types/note';
import { useTheme } from '../../hooks/useTheme';

interface SharePreviewProps {
  userId: string;
  noteId: string;
}

const customSanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code || []), 'className'],
    span: [...(defaultSchema.attributes?.span || []), 'className'],
    pre: [...(defaultSchema.attributes?.pre || []), 'className'],
    input: ['type', 'checked', 'disabled'],
  },
};

function ReadOnlyCodeBlock({ children, className }: { children?: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = (typeof children === 'string' ? children : String(children ?? '')).replace(/\n$/, '');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable; ignore
    }
  };

  return (
    <div className="code-block-container my-4 sm:my-6 rounded-xl overflow-hidden border border-[#e5e5e5] dark:border-[#27272a] bg-white dark:bg-[#18181b] shadow-xs">
      <div className="flex items-center justify-end px-3.5 py-2 bg-[#f5f5f4] dark:bg-[#202023] border-b border-[#e5e5e5] dark:border-[#27272a]">
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[28px] px-2.5 py-1 rounded-md bg-white dark:bg-[#27272a] hover:bg-zinc-100 dark:hover:bg-[#3f3f46] text-[#1c1917] dark:text-[#fafaf9] text-[11px] flex items-center gap-1.5 font-sans cursor-pointer shadow-2xs border border-[#e5e5e5] dark:border-[#3f3f46]"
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
      <pre className="m-0 p-3.5 sm:p-4 bg-white dark:bg-[#18181b] font-mono text-xs sm:text-[13px] leading-relaxed overflow-x-auto whitespace-pre">
        <code className={`block ${className || 'hljs'}`}>{children}</code>
      </pre>
    </div>
  );
}

export const SharePreview: React.FC<SharePreviewProps> = ({ userId, noteId }) => {
  const [note, setNote] = useState<Note | null | undefined>(undefined);
  useTheme('system');

  useEffect(() => {
    let mounted = true;
    getSharedNote(userId, noteId).then((n) => {
      if (mounted) setNote(n);
    });
    return () => {
      mounted = false;
    };
  }, [userId, noteId]);

  if (note === undefined) {
    return (
      <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#fafaf9] dark:bg-[#121214] text-[#a8a29e] text-xs font-mono space-y-2">
        <span className="text-xl animate-spin">◒</span>
        <span>Loading note...</span>
      </div>
    );
  }

  if (note === null) {
    return (
      <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#fafaf9] dark:bg-[#121214] text-[#1c1917] dark:text-[#fafaf9] px-6 text-center space-y-3">
        <FileWarning className="w-8 h-8 text-[#a8a29e]" />
        <p className="text-base font-semibold">This note isn't available</p>
        <p className="max-w-xs text-xs text-[#78716c] dark:text-[#a8a29e] leading-relaxed">
          The link may be wrong, or the owner has turned off sharing for this note.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[#fafaf9] dark:bg-[#121214] text-[#1c1917] dark:text-[#fafaf9]">
      <header
        className="h-14 shrink-0 border-b border-[#e7e5e4] dark:border-[#262626] px-4 sm:px-6 flex items-center justify-between bg-white dark:bg-[#1c1917]"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="text-base">◒</span>
          <span>Notes</span>
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#78716c] dark:text-[#a8a29e] bg-[#f5f5f4] dark:bg-[#262626] px-2.5 py-1 rounded-full">
          <Lock className="w-3 h-3" />
          Read only
        </span>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-8 lg:p-10">
        <div className="mx-auto markdown-body max-w-3xl lg:max-w-4xl">
          <h1 className="!mt-0 !border-0 !pb-0">{note.title}</h1>
          <p className="!mt-1 mb-8 text-xs text-[#a8a29e]">
            Last edited {new Date(note.updatedAt).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>

          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[
              [rehypeSanitize, customSanitizeSchema],
              [rehypeHighlight, { ignoreMissing: true }],
            ]}
            components={{
              pre({ children }: any) {
                let codeClassName = '';
                let codeChildren = children;
                if (React.isValidElement(children)) {
                  const childProps = children.props as { className?: string; children?: React.ReactNode };
                  codeClassName = childProps.className || '';
                  codeChildren = childProps.children;
                }
                return <ReadOnlyCodeBlock className={codeClassName}>{codeChildren}</ReadOnlyCodeBlock>;
              },
              code({ className, children }: any) {
                return (
                  <code
                    className={`px-1.5 py-0.5 rounded-md font-mono text-[0.875em] bg-[#f0f0f0] dark:bg-[#27272a] text-[#0969da] dark:text-[#79c0ff] border border-[#e5e5e5] dark:border-[#3f3f46] font-medium inline-block align-baseline ${className || ''}`}
                  >
                    {children}
                  </code>
                );
              },
              table({ children }: any) {
                return (
                  <div className="markdown-table-wrapper">
                    <table>{children}</table>
                  </div>
                );
              },
              input({ type, checked }: any) {
                if (type === 'checkbox') {
                  return (
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled
                      className="rounded border-zinc-300 dark:border-zinc-700 mr-2 p-1 cursor-not-allowed"
                    />
                  );
                }
                return null;
              },
              a({ children, href }: any) {
                const isExternal = href && (href.startsWith('http://') || href.startsWith('https://'));
                return (
                  <a
                    href={href}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className="text-zinc-900 dark:text-zinc-100 font-medium underline underline-offset-4 decoration-zinc-300 dark:decoration-zinc-700 hover:decoration-zinc-900 dark:hover:decoration-zinc-100 transition-colors break-words"
                  >
                    {children}
                  </a>
                );
              },
            }}
          >
            {note.content || '*This note is empty.*'}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
};
