import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Send,
  Loader2,
  FileText,
  Database,
  ListTodo,
  Network,
  GraduationCap,
  Tag,
  Copy,
  Check,
  ArrowDown,
  RefreshCw,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { aiClient } from '../../lib/aiClient';
import { Note } from '../../types/note';
import ReactMarkdown from 'react-markdown';
import { AIMermaidRenderer } from './AIMermaidRenderer';
import { Shimmer } from '../atoms/Shimmer';
import LoadingState from '../beautiful-ui/LoadingState';

interface AICopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeNote: Note | null;
  allNotes: Note[];
  onInsertMarkdown: (markdown: string) => void;
  onOpenStudyMode: () => void;
  onOpenMetadataModal: () => void;
  onSelectNote: (id: string) => void;
}

export const AICopilotDrawer: React.FC<AICopilotDrawerProps> = ({
  isOpen,
  onClose,
  activeNote,
  allNotes,
  onInsertMarkdown,
  onOpenStudyMode,
  onOpenMetadataModal,
  onSelectNote,
}) => {
  const [tab, setTab] = useState<'ask' | 'summary' | 'diagram'>('ask');

  // Ask AI State
  const [query, setQuery] = useState('');
  const [isKnowledgeBase, setIsKnowledgeBase] = useState(false);
  const [chatHistory, setChatHistory] = useState<
    Array<{
      role: 'user' | 'ai';
      text: string;
      citations?: Array<{ id: string; title: string }>;
    }>
  >([]);
  const [loadingAsk, setLoadingAsk] = useState(false);

  // Summary State
  const [summaryMode, setSummaryMode] = useState<'standard' | 'bullets' | 'actions'>('standard');
  const [summaryResult, setSummaryResult] = useState('');
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Diagram State
  const [diagramPrompt, setDiagramPrompt] = useState('');
  const [diagramType, setDiagramType] = useState('flowchart');
  const [diagramResult, setDiagramResult] = useState('');
  const [diagramStreaming, setDiagramStreaming] = useState(false);
  const [loadingDiagram, setLoadingDiagram] = useState(false);

  if (!isOpen) return null;

  // Handle Ask Submit
  const handleAskSubmit = async (customQuery?: string) => {
    const q = customQuery || query;
    if (!q.trim() || loadingAsk) return;

    const userMessage = { role: 'user' as const, text: q };
    setChatHistory((prev) => [...prev, userMessage]);
    setQuery('');
    setLoadingAsk(true);

    try {
      // Placeholder AI bubble that fills in as chunks stream in
      setChatHistory((prev) => [...prev, { role: 'ai', text: '' }]);

      const res = await aiClient.streamAsk(
        q,
        activeNote
          ? {
              id: activeNote.id,
              title: activeNote.title,
              content: activeNote.content,
            }
          : null,
        allNotes.map((n) => ({ id: n.id, title: n.title, content: n.content })),
        isKnowledgeBase,
        (delta) => {
          setChatHistory((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (!last || last.role !== 'ai') {
              next.push({ role: 'ai', text: delta });
            } else {
              next[next.length - 1] = { ...last, text: last.text + delta };
            }
            return next;
          });
        }
      );

      setChatHistory((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last && last.role === 'ai') {
          next[next.length - 1] = { ...last, text: res.answer, citations: res.citations };
        } else {
          next.push({
            role: 'ai',
            text: res.answer,
            citations: res.citations,
          });
        }
        return next;
      });
    } catch (err: any) {
      console.error('AI ask error:', err);
      setChatHistory((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        const errorText = `⚠️ Error: ${err.message || 'Could not complete request.'}`;
        if (last && last.role === 'ai') {
          next[next.length - 1] = { ...last, text: last.text ? `${last.text}\n\n${errorText}` : errorText };
        } else {
          next.push({ role: 'ai', text: errorText });
        }
        return next;
      });
    } finally {
      setLoadingAsk(false);
    }
  };

  // Handle Summary Generation
  const handleGenerateSummary = async (mode: 'standard' | 'bullets' | 'actions') => {
    if (!activeNote?.content.trim()) return;
    setSummaryMode(mode);
    setSummaryResult('');
    setLoadingSummary(true);
    try {
      const res = await aiClient.streamSummarize(
        { noteContent: activeNote.content, mode },
        (delta) => setSummaryResult((prev) => prev + delta)
      );
      setSummaryResult(res.summary);
    } catch (err: any) {
      console.error('Summary error:', err);
      setSummaryResult(`Error: ${err.message || 'Failed to generate summary'}`);
    } finally {
      setLoadingSummary(false);
    }
  };

  // Handle Diagram Generation
  const handleGenerateDiagram = async () => {
    if (!activeNote?.content.trim()) return;
    setDiagramResult('');
    setLoadingDiagram(true);
    setDiagramStreaming(true);
    try {
      const res = await aiClient.streamGenerateDiagram(
        diagramPrompt || `Diagram explaining ${activeNote.title}`,
        activeNote.content,
        diagramType,
        (delta) => setDiagramResult((prev) => prev + delta)
      );
      setDiagramResult(res.mermaid);
    } catch (err: any) {
      console.error('Diagram error:', err);
      alert(err.message || 'Failed to generate diagram');
    } finally {
      setLoadingDiagram(false);
      setDiagramStreaming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 sm:inset-y-0 sm:right-0 sm:left-auto z-50 w-full sm:w-[460px] md:w-[500px] bg-white dark:bg-[#18181b] border-l border-[#e5e5e5] dark:border-[#27272a] shadow-2xl flex flex-col text-[#1c1917] dark:text-[#fafaf9] animate-in slide-in-from-right duration-200"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e5e5e5] dark:border-[#27272a] bg-[#fafaf9] dark:bg-[#202023] shrink-0">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">AI Copilot</h2>
            <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa] truncate max-w-[240px]">
              {activeNote?.title || 'No active note'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onOpenStudyMode}
            className="p-1.5 rounded-lg text-[#737373] hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="Study Mode & Flashcards"
          >
            <GraduationCap className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenMetadataModal}
            className="p-1.5 rounded-lg text-[#737373] hover:text-amber-600 dark:hover:text-amber-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="Smart Metadata (Title & Tags)"
          >
            <Tag className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#737373] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center px-4 py-2 border-b border-[#e5e5e5] dark:border-[#27272a] gap-1 bg-[#f5f5f4]/50 dark:bg-[#18181b] shrink-0">
        <button
          onClick={() => setTab('ask')}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            tab === 'ask'
              ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] shadow-xs'
              : 'text-[#737373] dark:text-[#a1a1aa] hover:bg-zinc-200 dark:hover:bg-[#27272a]'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Ask AI</span>
        </button>

        <button
          onClick={() => {
            setTab('summary');
            if (!summaryResult && activeNote) handleGenerateSummary(summaryMode);
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            tab === 'summary'
              ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] shadow-xs'
              : 'text-[#737373] dark:text-[#a1a1aa] hover:bg-zinc-200 dark:hover:bg-[#27272a]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Summarize & Tasks</span>
        </button>

        <button
          onClick={() => setTab('diagram')}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            tab === 'diagram'
              ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] shadow-xs'
              : 'text-[#737373] dark:text-[#a1a1aa] hover:bg-zinc-200 dark:hover:bg-[#27272a]'
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>Diagrams</span>
        </button>
      </div>

      {/* Tab 1: Ask AI */}
      {tab === 'ask' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Scope Toggle */}
          <div className="px-4 py-2 bg-zinc-50 dark:bg-zinc-900/50 border-b border-[#e5e5e5] dark:border-[#27272a] flex items-center justify-between text-xs">
            <span className="text-[#737373] dark:text-[#a1a1aa] font-medium">Knowledge Scope:</span>
            <div className="flex items-center p-0.5 rounded-lg bg-zinc-200 dark:bg-zinc-800">
              <button
                type="button"
                onClick={() => setIsKnowledgeBase(false)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  !isKnowledgeBase ? 'bg-white dark:bg-[#27272a] text-[#1c1917] dark:text-[#fafaf9] shadow-2xs' : 'text-zinc-500'
                }`}
              >
                Current Note
              </button>
              <button
                type="button"
                onClick={() => setIsKnowledgeBase(true)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1 ${
                  isKnowledgeBase ? 'bg-emerald-600 text-white shadow-2xs font-semibold' : 'text-zinc-500'
                }`}
              >
                <Database className="w-3 h-3" />
                <span>All Notes ({allNotes.length})</span>
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {chatHistory.length === 0 ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold">
                    {isKnowledgeBase ? 'Ask your whole knowledge base' : 'Ask about this note'}
                  </p>
                  <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa] max-w-xs mx-auto">
                    {isKnowledgeBase
                      ? 'Query across all your notes to synthesize information with grounded citations.'
                      : 'Ask questions, request explanations, or generate code ideas from this note.'}
                  </p>
                </div>

                {/* Prompt Suggestions */}
                <div className="flex flex-col gap-1.5 max-w-xs mx-auto text-left pt-2">
                  {[
                    'What are the main key takeaways?',
                    'Explain this note like I am a beginner',
                    'Extract all actionable tasks',
                    'What are potential gaps or missing details?',
                  ].map((p, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleAskSubmit(p)}
                      className="p-2 rounded-xl text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500 text-zinc-700 dark:text-zinc-300 transition-colors text-left"
                    >
                      💡 {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chatHistory.map((msg, idx) => {
                const isStreamingMsg =
                  loadingAsk && msg.role === 'ai' && idx === chatHistory.length - 1;
                return (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  style={{ animation: 'fade-up 300ms cubic-bezier(0.23,1,0.32,1) both' }}
                >
                  <div
                    className={`max-w-[88%] p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-field text-ink rounded-br-xs'
                        : 'bg-surface text-ink rounded-bl-xs shadow-hairline'
                    }`}
                  >
                    {msg.role === 'ai' ? (
                      !msg.text ? (
                        <span className="inline-flex items-center gap-1.5 text-ink-2">
                          <span
                            className="size-3 shrink-0 rounded-full border-[1.5px] border-line-strong border-t-ink-2"
                            style={{ animation: 'spin 700ms linear infinite' }}
                          />
                          <Shimmer className="text-[12.5px] font-medium">Thinking</Shimmer>
                        </span>
                      ) : isStreamingMsg ? (
                        <p className="whitespace-pre-wrap">
                          {msg.text.split(' ').map((word, i) => (
                            <span
                              key={i}
                              className="inline will-change-[filter,opacity]"
                              style={{ animation: 'stream-in 420ms cubic-bezier(0.22,0.61,0.25,1) both' }}
                            >
                              {word}{' '}
                            </span>
                          ))}
                          <span
                            aria-hidden="true"
                            className="ml-0.5 inline-block h-3 w-0.5 translate-y-0.5 rounded-full bg-ink"
                            style={{ animation: 'fade-in 150ms ease-out both' }}
                          />
                        </p>
                      ) : (
                        <div className="markdown-body prose prose-xs dark:prose-invert max-w-none">
                          <ReactMarkdown>{msg.text}</ReactMarkdown>
                        </div>
                      )
                    ) : (
                      <p>{msg.text}</p>
                    )}

                    {/* Citations / sources row */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-line space-y-1.5">
                        <span className="text-[10.5px] font-medium text-ink-2">
                          {msg.citations.length} source{msg.citations.length > 1 ? 's' : ''}
                        </span>
                        <div className="flex flex-col rounded-control bg-inset p-1 shadow-hairline">
                          {msg.citations.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => onSelectNote(c.id)}
                              className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[12px] text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink text-left cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0 text-accent" />
                              <span className="truncate">{c.title}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                );
              })
            )}
          </div>

          {/* Ask Input */}
          <div className="p-3 border-t border-line bg-surface shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskSubmit();
              }}
              className="flex items-end gap-2 rounded-control border border-line bg-field p-2 shadow-hairline transition-[border-color,box-shadow] duration-150 focus-within:border-line-strong"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isKnowledgeBase ? 'Ask anything across your notes...' : 'Ask about this note...'}
                className="flex-1 bg-transparent px-1.5 py-1 text-xs outline-none text-ink placeholder:text-ink-3"
              />
              <button
                type="submit"
                disabled={!query.trim() || loadingAsk}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg transition-[background-color,color,transform] duration-200 enabled:active:scale-[0.96] disabled:opacity-40 cursor-pointer"
                style={{
                  background: query.trim() ? 'var(--ink)' : 'var(--line-strong)',
                  color: query.trim() ? 'var(--surface)' : 'var(--ink-2)',
                }}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 2: Summarize & Tasks */}
      {tab === 'summary' && (
        <div className="flex-1 flex flex-col p-4 overflow-y-auto space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => handleGenerateSummary('standard')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                summaryMode === 'standard'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Executive Summary
            </button>
            <button
              onClick={() => handleGenerateSummary('bullets')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                summaryMode === 'bullets'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Bullet Points
            </button>
            <button
              onClick={() => handleGenerateSummary('actions')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex items-center gap-1 ${
                summaryMode === 'actions'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <ListTodo className="w-3.5 h-3.5" />
              <span>Action Items</span>
            </button>
          </div>

          <div className="flex-1 min-h-[220px] p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafaf9] dark:bg-[#202023] overflow-y-auto">
            {loadingSummary && !summaryResult ? (
              <div className="py-16 flex items-center justify-center">
                <LoadingState label="Generating summary" variant="Dots" />
              </div>
            ) : summaryResult ? (
              <div className="markdown-body prose prose-xs dark:prose-invert max-w-none text-xs sm:text-sm">
                <ReactMarkdown>{summaryResult}</ReactMarkdown>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-zinc-400">
                Click a button above to summarize this note.
              </div>
            )}
          </div>

          {summaryResult && !loadingSummary && (
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(summaryResult);
                  setCopiedSummary(true);
                  setTimeout(() => setCopiedSummary(false), 2000);
                }}
                className="min-h-[32px] px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-xs font-medium flex items-center gap-1.5"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={() => onInsertMarkdown(`\n\n${summaryResult}\n\n`)}
                className="min-h-[32px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Insert Into Note</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Diagram Generator */}
      {tab === 'diagram' && (
        <div className="flex-1 flex flex-col p-4 overflow-y-auto space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Diagram Description or Request:
            </label>
            <input
              type="text"
              value={diagramPrompt}
              onChange={(e) => setDiagramPrompt(e.target.value)}
              placeholder="e.g. Architecture diagram of components and database flow..."
              className="w-full bg-zinc-100 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-xl text-xs outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-between">
            <select
              value={diagramType}
              onChange={(e) => setDiagramType(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 outline-none text-zinc-700 dark:text-zinc-300"
            >
              <option value="flowchart">Flowchart</option>
              <option value="sequence">Sequence Diagram</option>
              <option value="mindmap">Mindmap</option>
              <option value="architecture">System Architecture</option>
            </select>

            <button
              onClick={handleGenerateDiagram}
              disabled={loadingDiagram}
              className="min-h-[32px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
            >
              {loadingDiagram ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Generate Mermaid Diagram</span>
            </button>
          </div>

          {/* Diagram Render Area */}
          <div className="flex-1 min-h-[220px]">
            {loadingDiagram && !diagramResult ? (
              <div className="py-16 flex items-center justify-center">
                <LoadingState label="Generating diagram" variant="Orbit" />
              </div>
            ) : diagramStreaming ? (
              <div className="space-y-2">
                <LoadingState label="Streaming diagram source" variant="Drive" />
                <pre className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 whitespace-pre-wrap max-h-64 overflow-y-auto">
                  {diagramResult || 'Waiting for first token...'}
                </pre>
              </div>
            ) : diagramResult ? (
              <div className="space-y-3">
                <AIMermaidRenderer chart={diagramResult} />

                <div className="flex justify-end">
                  <button
                    onClick={() => onInsertMarkdown(`\n\n\`\`\`mermaid\n${diagramResult}\n\`\`\`\n\n`)}
                    className="min-h-[32px] px-3.5 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Insert Diagram Into Note</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
                Describe a diagram above or click Generate to visually illustrate this note's concepts.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
