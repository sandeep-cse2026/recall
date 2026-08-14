import React, { useEffect, useRef, useState } from 'react';
import { Settings } from '../../types/note';
import { AIFloatingToolbar } from '../ai/AIFloatingToolbar';
import { AISuggestionDiffModal } from '../ai/AISuggestionDiffModal';

interface MarkdownEditorProps {
  content: string;
  onChange: (newContent: string) => void;
  settings: Settings;
  onScroll?: (e: React.UIEvent<HTMLTextAreaElement>) => void;
}

export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  content,
  onChange,
  settings,
  onScroll,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Selection AI state
  const [selectedText, setSelectedText] = useState('');
  const [selectionRange, setSelectionRange] = useState<{ start: number; end: number } | null>(null);
  const [toolbarPosition, setToolbarPosition] = useState<{ top: number; left: number } | undefined>(undefined);
  const [diffModalData, setDiffModalData] = useState<{
    isOpen: boolean;
    actionTitle: string;
    original: string;
    suggested: string;
  }>({
    isOpen: false,
    actionTitle: '',
    original: '',
    suggested: '',
  });

  // Auto-focus on desktop mount
  useEffect(() => {
    if (textareaRef.current && window.innerWidth >= 768) {
      textareaRef.current.focus();
    }
  }, []);

  /**
   * Track text selection for floating AI toolbar
   */
  const handleSelect = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (end > start) {
      const text = textarea.value.substring(start, end);
      if (text.trim().length > 2) {
        setSelectedText(text);
        setSelectionRange({ start, end });

        // Calculate rough screen position for floating toolbar
        const rect = textarea.getBoundingClientRect();
        setToolbarPosition({
          top: Math.max(rect.top + 60, 100),
          left: Math.max(rect.left + 40, 20),
        });
        return;
      }
    }
    // If no text selected
    setSelectedText('');
    setSelectionRange(null);
  };

  /**
   * Handle Tab key, Enter key list continuation, and Markdown shortcuts
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;

    // 1. Tab Key: Insert 2 spaces
    if (e.key === 'Tab') {
      e.preventDefault();
      const newValue = value.substring(0, start) + '  ' + value.substring(end);
      onChange(newValue);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2;
      }, 0);
      return;
    }

    // 2. Enter Key: List & Checkbox continuation
    if (e.key === 'Enter') {
      const currentLine = value.substring(0, start).split('\n').pop() || '';

      // Checkbox continuation: `- [ ] ` or `- [x] `
      const taskMatch = currentLine.match(/^(\s*)-\s+\[[ xX]\]\s+/);
      if (taskMatch) {
        const prefix = taskMatch[1] || '';
        if (currentLine.trim() === '- [ ]' || currentLine.trim() === '- [x]') {
          e.preventDefault();
          const lineStart = start - currentLine.length;
          const newValue = value.substring(0, lineStart) + value.substring(start);
          onChange(newValue);
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = lineStart;
          }, 0);
          return;
        }

        e.preventDefault();
        const continuation = `\n${prefix}- [ ] `;
        const newValue = value.substring(0, start) + continuation + value.substring(end);
        onChange(newValue);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + continuation.length;
        }, 0);
        return;
      }

      // Unordered list continuation: `- ` or `* `
      const listMatch = currentLine.match(/^(\s*)([-*])\s+/);
      if (listMatch) {
        const indent = listMatch[1] || '';
        const bullet = listMatch[2];
        if (currentLine.trim() === '-' || currentLine.trim() === '*') {
          e.preventDefault();
          const lineStart = start - currentLine.length;
          const newValue = value.substring(0, lineStart) + value.substring(start);
          onChange(newValue);
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = lineStart;
          }, 0);
          return;
        }

        e.preventDefault();
        const continuation = `\n${indent}${bullet} `;
        const newValue = value.substring(0, start) + continuation + value.substring(end);
        onChange(newValue);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + continuation.length;
        }, 0);
        return;
      }

      // Ordered list continuation: `1. `
      const numMatch = currentLine.match(/^(\s*)(\d+)\.\s+/);
      if (numMatch) {
        const indent = numMatch[1] || '';
        const num = parseInt(numMatch[2], 10);
        if (currentLine.trim() === `${num}.`) {
          e.preventDefault();
          const lineStart = start - currentLine.length;
          const newValue = value.substring(0, lineStart) + value.substring(start);
          onChange(newValue);
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = lineStart;
          }, 0);
          return;
        }

        e.preventDefault();
        const continuation = `\n${indent}${num + 1}. `;
        const newValue = value.substring(0, start) + continuation + value.substring(end);
        onChange(newValue);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + continuation.length;
        }, 0);
        return;
      }
    }

    // 3. Command/Ctrl Shortcuts for Bold, Italic & Code
    if (e.metaKey || e.ctrlKey) {
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        wrapSelection(textarea, '**', '**', onChange);
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        wrapSelection(textarea, '*', '*', onChange);
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        wrapSelection(textarea, '`', '`', onChange);
      }
    }
  };

  const wrapSelection = (
    textarea: HTMLTextAreaElement,
    before: string,
    after: string,
    updateFn: (val: string) => void
  ) => {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;
    const selected = val.substring(start, end);

    const replacement = `${before}${selected || 'text'}${after}`;
    const newVal = val.substring(0, start) + replacement + val.substring(end);
    updateFn(newVal);

    setTimeout(() => {
      textarea.focus();
      if (selected) {
        textarea.setSelectionRange(start + before.length, end + before.length);
      } else {
        textarea.setSelectionRange(start + before.length, start + before.length + 4);
      }
    }, 0);
  };

  // Replace selection with AI suggestion
  const handleAcceptSuggestion = (suggested: string) => {
    if (!selectionRange) {
      onChange(content + '\n' + suggested);
      return;
    }
    const { start, end } = selectionRange;
    const updated = content.substring(0, start) + suggested + content.substring(end);
    onChange(updated);
    setSelectedText('');
    setSelectionRange(null);
  };

  // Insert AI suggestion below selection
  const handleInsertBelow = (suggested: string) => {
    if (!selectionRange) {
      onChange(content + '\n\n' + suggested);
      return;
    }
    const { end } = selectionRange;
    const updated = content.substring(0, end) + '\n\n' + suggested + '\n' + content.substring(end);
    onChange(updated);
    setSelectedText('');
    setSelectionRange(null);
  };

  const fontClass =
    settings.fontFamily === 'mono'
      ? 'font-mono'
      : settings.fontFamily === 'serif'
      ? 'font-serif'
      : 'font-sans';

  const lines = content.split('\n');

  return (
    <div className="relative h-full flex w-full bg-white dark:bg-[#1c1917] overflow-hidden">
      {/* Optional Line Numbers */}
      {settings.showLineNumbers && (
        <div className="hidden sm:block py-4 sm:py-8 pl-3 pr-2 select-none text-right text-xs font-mono text-[#a8a29e] dark:text-[#78716c] bg-[#f5f5f4]/50 dark:bg-[#262626]/30 border-r border-[#e7e5e4] dark:border-[#262626] shrink-0">
          {lines.map((_, i) => (
            <div key={i} style={{ lineHeight: settings.lineHeight }}>
              {i + 1}
            </div>
          ))}
        </div>
      )}

      {/* Main Textarea Container */}
      <div className="flex-1 h-full w-full flex justify-center overflow-hidden relative">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onSelect={handleSelect}
          onMouseUp={handleSelect}
          onTouchEnd={handleSelect}
          onScroll={onScroll}
          placeholder="Type Markdown content here... (Select any text to ask AI)"
          style={{
            fontSize: `max(16px, ${settings.fontSize}px)`,
            lineHeight: settings.lineHeight,
          }}
          className={`w-full max-w-5xl h-full p-4 sm:p-8 bg-transparent text-[#44403c] dark:text-[#e7e5e4] resize-none focus:outline-none ${fontClass} ${
            settings.wordWrap ? 'whitespace-pre-wrap' : 'whitespace-pre overflow-x-auto'
          } selection:bg-emerald-100 dark:selection:bg-emerald-950/60`}
          spellCheck={false}
        />

        {/* Floating AI Toolbar for selected text */}
        {selectedText && (
          <AIFloatingToolbar
            selectedText={selectedText}
            noteContext={content}
            position={toolbarPosition}
            onOpenSuggestion={(actionTitle, original, suggested) => {
              setDiffModalData({
                isOpen: true,
                actionTitle,
                original,
                suggested,
              });
            }}
            onClose={() => setSelectedText('')}
          />
        )}
      </div>

      {/* Suggestion Diff Modal */}
      <AISuggestionDiffModal
        isOpen={diffModalData.isOpen}
        onClose={() => setDiffModalData((prev) => ({ ...prev, isOpen: false }))}
        originalText={diffModalData.original}
        suggestedText={diffModalData.suggested}
        actionTitle={diffModalData.actionTitle}
        onAccept={handleAcceptSuggestion}
        onInsertBelow={handleInsertBelow}
      />
    </div>
  );
};
