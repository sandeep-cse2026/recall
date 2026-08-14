import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Wand2,
  CheckCheck,
  Minimize2,
  Maximize2,
  Languages,
  Briefcase,
  HelpCircle,
  ChevronRight,
  Check,
  X,
  RotateCcw,
  Send,
} from 'lucide-react';
import { aiClient, AITransformOptions } from '../../lib/aiClient';
import { Shimmer } from '../atoms/Shimmer';

interface AIFloatingToolbarProps {
  selectedText: string;
  noteContext?: string;
  onOpenSuggestion: (actionTitle: string, original: string, suggested: string) => void;
  onClose: () => void;
  position?: { top: number; left: number };
}

type Mode = 'idle' | 'thinking' | 'streaming' | 'result';

const control =
  'inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-ink transition-[background-color,color,transform] duration-150 hover:bg-hover active:scale-[0.96] cursor-pointer disabled:opacity-40 disabled:pointer-events-none';

const primary =
  'inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-ink px-2.5 text-[12.5px] font-medium text-canvas shadow-hairline transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.96] cursor-pointer';

export const AIFloatingToolbar: React.FC<AIFloatingToolbarProps> = ({
  selectedText,
  noteContext,
  onOpenSuggestion,
  onClose,
  position,
}) => {
  const [mode, setMode] = useState<Mode>('idle');
  const [customPrompt, setCustomPrompt] = useState('');
  const [showPromptInput, setShowPromptInput] = useState(false);
  const [showTranslateList, setShowTranslateList] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [actionTitle, setActionTitle] = useState('');
  const [streamedText, setStreamedText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  const lastRunRef = useRef<{ options: AITransformOptions; title: string } | null>(null);
  const streamedTextRef = useRef('');

  const barRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previousModeRef = useRef<Mode>('idle');
  const lastWidthRef = useRef(0);
  const widthAnimationRef = useRef<Animation | null>(null);

  useEffect(() => {
    if (showPromptInput && inputRef.current) inputRef.current.focus();
  }, [showPromptInput]);

  // Animate the pill's intrinsic width whenever the mode changes shape.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const content = contentRef.current;
    if (!bar || !content) return;

    const nextWidth = Math.ceil(content.getBoundingClientRect().width) + 8;
    const previousWidth = lastWidthRef.current || Math.ceil(bar.getBoundingClientRect().width);

    if (previousModeRef.current !== mode && Math.abs(nextWidth - previousWidth) > 1) {
      widthAnimationRef.current?.cancel();
      const animation = bar.animate(
        [{ width: `${previousWidth}px` }, { width: `${nextWidth}px` }],
        { duration: 260, easing: 'cubic-bezier(0.23,1,0.32,1)' }
      );
      widthAnimationRef.current = animation;
      animation.onfinish = () => {
        lastWidthRef.current = nextWidth;
        widthAnimationRef.current = null;
      };
    } else {
      lastWidthRef.current = nextWidth;
    }
    previousModeRef.current = mode;
  }, [mode, streamedText, expanded, showPromptInput, showTranslateList]);

  if (!selectedText || !selectedText.trim()) return null;

  const runTransform = async (options: AITransformOptions, title: string) => {
    setErrorMsg('');
    setShowPromptInput(false);
    setShowTranslateList(false);
    setExpanded(false);
    setActionTitle(title);
    setStreamedText('');
    streamedTextRef.current = '';
    lastRunRef.current = { options, title };
    setMode('thinking');

    let firstDelta = true;
    try {
      const res = await aiClient.streamTransform(options, (delta) => {
        if (firstDelta) {
          firstDelta = false;
          setMode('streaming');
        }
        streamedTextRef.current += delta;
        setStreamedText(streamedTextRef.current);
      });
      setStreamedText(res.result || streamedTextRef.current);
      setMode('result');
    } catch (err: any) {
      console.error('Floating AI action error:', err);
      setErrorMsg(err.message || 'AI request failed');
      setMode('idle');
    }
  };

  const handleAction = (
    action: AITransformOptions['action'],
    instruction?: string,
    title?: string
  ) => {
    runTransform(
      { action, text: selectedText, context: noteContext, instruction },
      title || action
    );
  };

  const handleCustom = () => {
    if (!customPrompt.trim()) return;
    runTransform(
      { action: 'custom', text: selectedText, context: noteContext, customPrompt },
      customPrompt.trim()
    );
  };

  const retry = () => {
    if (!lastRunRef.current) return;
    runTransform(lastRunRef.current.options, lastRunRef.current.title);
  };

  const keep = () => {
    onOpenSuggestion(actionTitle, selectedText, streamedText);
    onClose();
  };

  const discard = () => {
    setMode('idle');
    setStreamedText('');
    setCustomPrompt('');
  };

  const languages = ['Spanish', 'French', 'German', 'Hindi', 'Japanese', 'Chinese', 'Portuguese'];
  const busy = mode === 'thinking' || mode === 'streaming';

  return (
    <div
      className="fixed z-40 animate-in fade-in zoom-in-95 duration-150"
      style={
        position
          ? {
              top: `${Math.min(position.top + 8, window.innerHeight - 160)}px`,
              left: `${Math.min(Math.max(16, position.left), window.innerWidth - 360)}px`,
            }
          : { bottom: '24px', right: '24px' }
      }
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={barRef}
        className="flex flex-col overflow-hidden rounded-2xl bg-surface p-1 font-sans text-ink shadow-overlay max-w-[92vw] sm:max-w-md"
      >
        <div ref={contentRef} className="flex w-fit max-w-full flex-col gap-1">
          {/* Quick actions row */}
          {mode === 'idle' && !showPromptInput && !showTranslateList && (
            <div className="flex items-center gap-1 overflow-x-auto py-0.5 px-1 scrollbar-none">
              <button type="button" onClick={() => setShowPromptInput(true)} className={primary}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask AI...</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('rewrite', undefined, 'Improve Writing')}
                className={control}
                title="Improve clarity & flow"
              >
                <Wand2 className="w-3 h-3 text-accent" />
                <span>Rewrite</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('fix_grammar', undefined, 'Fix Grammar')}
                className={control}
                title="Fix grammar, spelling & punctuation"
              >
                <CheckCheck className="w-3 h-3 text-blue-500" />
                <span>Fix</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('make_concise', undefined, 'Make Concise')}
                className={control}
                title="Shorten and make punchy"
              >
                <Minimize2 className="w-3 h-3 text-amber-500" />
                <span>Concise</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('simplify', undefined, 'Simplify')}
                className={control}
                title="Explain like I'm 5"
              >
                <HelpCircle className="w-3 h-3 text-purple-500" />
                <span>Simplify</span>
              </button>

              <div
                className="flex items-center gap-1 overflow-hidden transition-[max-width,opacity] duration-300"
                style={{ maxWidth: expanded ? 320 : 0, opacity: expanded ? 1 : 0 }}
              >
                <button
                  type="button"
                  onClick={() => handleAction('make_professional', undefined, 'Make Professional')}
                  className={control}
                  title="Rewrite in a professional tone"
                >
                  <Briefcase className="w-3 h-3 text-sky-500" />
                  <span>Professional</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('expand', undefined, 'Expand')}
                  className={control}
                  title="Add more detail"
                >
                  <Maximize2 className="w-3 h-3 text-teal-500" />
                  <span>Expand</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTranslateList(true)}
                  className={control}
                >
                  <Languages className="w-3 h-3 text-rose-500" />
                  <span>Translate</span>
                </button>
              </div>

              <button
                type="button"
                aria-label={expanded ? 'Show fewer actions' : 'Show more actions'}
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-3 transition-[background-color,transform] duration-200 hover:bg-hover-2 hover:text-ink-2 cursor-pointer"
              >
                <span
                  className="flex transition-transform duration-300"
                  style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          )}

          {/* Translate language list */}
          {mode === 'idle' && showTranslateList && (
            <div className="flex items-center gap-1.5 p-1">
              <span className="text-xs font-semibold text-ink-3 px-1 shrink-0">To:</span>
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                {languages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => handleAction('translate', lang, `Translate to ${lang}`)}
                    className="min-h-7 px-2 py-0.5 rounded-lg text-xs hover:bg-hover text-ink font-medium whitespace-nowrap cursor-pointer"
                  >
                    {lang}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowTranslateList(false)}
                className="text-xs text-ink-3 hover:text-ink px-1.5 shrink-0"
              >
                Back
              </button>
            </div>
          )}

          {/* Custom AI prompt */}
          {mode === 'idle' && showPromptInput && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCustom();
              }}
              className="flex items-center gap-2 p-1 w-full min-w-65"
            >
              <Sparkles className="w-4 h-4 text-accent shrink-0 ml-1" />
              <input
                ref={inputRef}
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Ask AI to transform or explain..."
                className="flex-1 bg-transparent text-xs outline-none placeholder:text-ink-3 text-ink min-w-45"
              />
              <button
                type="submit"
                disabled={!customPrompt.trim()}
                className="p-1.5 rounded-lg bg-ink text-canvas disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowPromptInput(false)}
                className="text-xs text-ink-3 hover:text-ink px-1"
              >
                Cancel
              </button>
            </form>
          )}

          {/* Thinking / streaming */}
          {busy && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 min-w-50">
              <span
                className="size-3 shrink-0 rounded-full border-[1.5px] border-line-strong border-t-ink-2"
                style={{ animation: 'spin 700ms linear infinite' }}
              />
              {mode === 'thinking' ? (
                <Shimmer className="text-[12.5px] font-medium">{actionTitle}…</Shimmer>
              ) : (
                <span className="text-[12.5px] font-medium text-ink-2">{actionTitle}…</span>
              )}
            </div>
          )}

          {/* Result actions */}
          {mode === 'result' && (
            <div className="flex items-center gap-0.5 px-0.5 py-0.5">
              <button type="button" onClick={keep} className={primary}>
                <Check className="w-3.5 h-3.5" />
                Keep
              </button>
              <button type="button" onClick={discard} className={control}>
                <X className="w-3.5 h-3.5" />
                Discard
              </button>
              <span className="mx-0.5 h-4 w-px shrink-0 bg-line" />
              <button
                type="button"
                aria-label="Try again"
                onClick={retry}
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-3 transition-[background-color,color,transform] duration-150 hover:bg-hover-2 hover:text-ink-2 active:scale-[0.96] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Streamed / result preview */}
        {(mode === 'streaming' || mode === 'result') && streamedText && (
          <div className="mt-1 max-h-40 overflow-y-auto rounded-xl bg-inset px-3 py-2 text-xs leading-relaxed text-ink whitespace-pre-wrap border-t border-line">
            {streamedText}
            {mode === 'streaming' && (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-3 w-0.5 translate-y-0.5 rounded-full bg-ink"
                style={{ animation: 'fade-in 150ms ease-out both' }}
              />
            )}
          </div>
        )}

        {errorMsg && (
          <div className="mt-1 px-2.5 py-1.5 flex items-center gap-2 text-[11px] text-red bg-red-tint rounded-lg">
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
