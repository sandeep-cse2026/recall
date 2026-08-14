import React, { useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { Settings } from '../../types/note';
import { CodeBlock } from './CodeBlock';

interface MarkdownPreviewProps {
  content: string;
  onContentChange: (newContent: string) => void;
  settings: Settings;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  onCopyCode?: () => void;
}

// Custom sanitize schema allowing checkboxes & class names for hljs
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

export const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({
  content,
  onContentChange,
  settings,
  onScroll,
  onCopyCode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * Handle interactive task checkbox click in preview
   */
  const handleTaskToggle = (taskIndex: number) => {
    let currentTaskCount = 0;
    const lines = content.split('\n');

    const updatedLines = lines.map((line) => {
      const match = line.match(/^(\s*[-*]\s+\[)([ xX])(\].*)$/);
      if (match) {
        if (currentTaskCount === taskIndex) {
          const newCheck = match[2] === ' ' ? 'x' : ' ';
          currentTaskCount++;
          return `${match[1]}${newCheck}${match[3]}`;
        }
        currentTaskCount++;
      }
      return line;
    });

    onContentChange(updatedLines.join('\n'));
  };

  let taskCounter = 0;

  return (
    <div
      ref={containerRef}
      onScroll={onScroll}
      className="h-full w-full overflow-y-auto p-4 sm:p-8 lg:p-10 bg-[#fafaf9] dark:bg-[#121214] text-[#1c1917] dark:text-[#fafaf9]"
    >
      {/* Centered reading container with max width to avoid stretching on ultrawides/4K */}
      <div
        className={`mx-auto markdown-body max-w-3xl lg:max-w-4xl ${
          settings.fontFamily === 'serif'
            ? 'font-serif'
            : settings.fontFamily === 'mono'
            ? 'font-mono'
            : 'font-sans'
        }`}
        style={{ fontSize: `clamp(15px, ${settings.fontSize}px, 24px)` }}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[
            [rehypeSanitize, customSanitizeSchema],
            [rehypeHighlight, { ignoreMissing: true }],
          ]}
          components={{
            // Render fenced code blocks with proper syntax highlighting, copy button, and responsive layout
            pre({ node, children, ...props }: any) {
              // In react-markdown, the single child of <pre> is the <code> element
              let codeClassName = '';
              let codeChildren = children;

              if (React.isValidElement(children)) {
                const childProps = children.props as { className?: string; children?: React.ReactNode };
                codeClassName = childProps.className || '';
                codeChildren = childProps.children;
              }

              return (
                <CodeBlock className={codeClassName} onCopyCode={onCopyCode}>
                  {codeChildren}
                </CodeBlock>
              );
            },
            // Render inline code snippets cleanly as distinct subtle badges
            code({ node, className, children, ...props }: any) {
              return (
                <code
                  className={`px-1.5 py-0.5 rounded-md font-mono text-[0.875em] bg-[#f0f0f0] dark:bg-[#27272a] text-[#0969da] dark:text-[#79c0ff] border border-[#e5e5e5] dark:border-[#3f3f46] font-medium inline-block align-baseline ${className || ''}`}
                  {...props}
                >
                  {children}
                </code>
              );
            },
            // Responsive table wrapper to prevent mobile overflow
            table({ node, children, ...props }: any) {
              return (
                <div className="markdown-table-wrapper">
                  <table {...props}>{children}</table>
                </div>
              );
            },
            // Interactive checkbox component with comfortable touch area
            input({ node, type, checked, ...props }: any) {
              if (type === 'checkbox') {
                const currentIndex = taskCounter++;
                return (
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleTaskToggle(currentIndex)}
                    className="cursor-pointer rounded border-zinc-300 dark:border-zinc-700 text-zinc-900 focus:ring-0 mr-2 p-1"
                    {...props}
                  />
                );
              }
              return <input type={type} {...props} />;
            },
            // Secure Links with overflow handling
            a({ node, children, href, ...props }: any) {
              const isExternal = href && (href.startsWith('http://') || href.startsWith('https://'));
              return (
                <a
                  href={href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="text-zinc-900 dark:text-zinc-100 font-medium underline underline-offset-4 decoration-zinc-300 dark:decoration-zinc-700 hover:decoration-zinc-900 dark:hover:decoration-zinc-100 transition-colors break-words"
                  {...props}
                >
                  {children}
                </a>
              );
            },
          }}
        >
          {content || '*No content yet...*'}
        </ReactMarkdown>
      </div>
    </div>
  );
};
