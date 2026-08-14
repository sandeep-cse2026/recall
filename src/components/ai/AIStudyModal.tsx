import React, { useState, useEffect } from 'react';
import { X, Sparkles, ChevronLeft, ChevronRight, Rotate3d, CheckCircle2, XCircle, Award, RefreshCw, Loader2, BookOpen, BrainCircuit } from 'lucide-react';
import { aiClient, AIStudyData } from '../../lib/aiClient';

interface AIStudyModalProps {
  isOpen: boolean;
  onClose: () => void;
  noteTitle: string;
  noteContent: string;
}

export const AIStudyModal: React.FC<AIStudyModalProps> = ({
  isOpen,
  onClose,
  noteTitle,
  noteContent,
}) => {
  const [activeMode, setActiveMode] = useState<'flashcards' | 'quiz' | 'concepts'>('flashcards');
  const [data, setData] = useState<AIStudyData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showQuizResults, setShowQuizResults] = useState(false);

  useEffect(() => {
    if (isOpen && !data && !loading) {
      loadStudyData();
    }
  }, [isOpen, noteContent]);

  const loadStudyData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await aiClient.generateStudyMaterials(noteContent);
      setData(res);
      setCardIndex(0);
      setIsFlipped(false);
      setSelectedAnswers({});
      setShowQuizResults(false);
    } catch (err: any) {
      console.error('Study mode error:', err);
      setError(err.message || 'Failed to generate study materials');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentCard = data?.flashcards?.[cardIndex];
  const totalCards = data?.flashcards?.length || 0;

  const handleNextCard = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1) % totalCards);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev - 1 + totalCards) % totalCards);
  };

  const handleOptionSelect = (qIdx: number, optIdx: number) => {
    if (showQuizResults) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  // Calculate quiz score
  const quizScore = data?.quiz
    ? data.quiz.reduce((acc, q, idx) => {
        return selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc;
      }, 0)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100">
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88dvh] text-[#1c1917] dark:text-[#fafaf9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0 bg-[#fafaf9] dark:bg-[#202023]">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <BrainCircuit className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <span>AI Study Mode</span>
                <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 truncate max-w-[180px]">
                  {noteTitle || 'Note'}
                </span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadStudyData}
              disabled={loading}
              className="p-1.5 rounded-lg text-[#78716c] dark:text-[#a8a29e] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="Regenerate questions & flashcards"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0 bg-[#f5f5f4]/50 dark:bg-[#18181b]">
          <button
            onClick={() => setActiveMode('flashcards')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeMode === 'flashcards'
                ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] shadow-xs'
                : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-zinc-200 dark:hover:bg-[#27272a]'
            }`}
          >
            <Rotate3d className="w-3.5 h-3.5" />
            <span>Flashcards ({totalCards})</span>
          </button>

          <button
            onClick={() => setActiveMode('quiz')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeMode === 'quiz'
                ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] shadow-xs'
                : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-zinc-200 dark:hover:bg-[#27272a]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Interactive Quiz ({data?.quiz?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveMode('concepts')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeMode === 'concepts'
                ? 'bg-[#1c1917] text-white dark:bg-[#fafaf9] dark:text-[#1c1917] shadow-xs'
                : 'text-[#78716c] dark:text-[#a8a29e] hover:bg-zinc-200 dark:hover:bg-[#27272a]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Key Concepts</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 flex flex-col justify-center items-center min-h-[320px]">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3 text-center">
              <Loader2 className="w-7 h-7 text-indigo-500 animate-spin" />
              <p className="text-xs text-[#78716c] dark:text-[#a8a29e]">
                Generating flashcards & quiz from your notes with Gemini...
              </p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 text-xs border border-red-200 dark:border-red-900/50 text-center">
              <p className="font-semibold mb-1">Failed to generate study materials</p>
              <p>{error}</p>
              <button
                onClick={loadStudyData}
                className="mt-3 px-3 py-1.5 rounded-lg bg-red-600 text-white font-medium text-xs"
              >
                Retry
              </button>
            </div>
          ) : activeMode === 'flashcards' && currentCard ? (
            /* 3D Flip Card */
            <div className="w-full max-w-md flex flex-col items-center space-y-4 my-auto">
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                className="w-full h-56 sm:h-64 rounded-2xl border-2 border-[#e7e5e4] dark:border-[#3f3f46] bg-[#fafaf9] dark:bg-[#202023] p-6 flex flex-col justify-between cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-500 transition-all shadow-md select-none group"
              >
                <div className="flex items-center justify-between text-xs text-[#a8a29e]">
                  <span className="font-mono font-medium">
                    Card {cardIndex + 1} of {totalCards}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-[10px] uppercase font-mono">
                    {isFlipped ? 'Answer' : 'Question'}
                  </span>
                </div>

                <div className="flex items-center justify-center text-center px-2">
                  <p className="text-base sm:text-lg font-medium leading-relaxed text-[#1c1917] dark:text-[#fafaf9]">
                    {isFlipped ? currentCard.back : currentCard.front}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#a8a29e] group-hover:text-indigo-500 transition-colors">
                  <span className="italic">Click to flip card</span>
                  <Rotate3d className="w-4 h-4" />
                </div>
              </div>

              {/* Card Navigation */}
              <div className="flex items-center justify-between w-full px-2">
                <button
                  onClick={handlePrevCard}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="min-h-[36px] px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors shadow-xs"
                >
                  {isFlipped ? 'Show Question' : 'Show Answer'}
                </button>

                <button
                  onClick={handleNextCard}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium flex items-center gap-1 transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : activeMode === 'quiz' && data?.quiz ? (
            /* Interactive Quiz Mode */
            <div className="w-full space-y-6 my-auto max-w-xl">
              {data.quiz.map((q, qIdx) => {
                const selected = selectedAnswers[qIdx];
                const isCorrect = selected === q.correctIndex;
                return (
                  <div
                    key={qIdx}
                    className="p-4 sm:p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafaf9] dark:bg-[#202023] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold leading-snug text-[#1c1917] dark:text-[#fafaf9]">
                        {qIdx + 1}. {q.question}
                      </p>
                      {showQuizResults && (
                        <div>
                          {isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {q.options.map((opt, optIdx) => {
                        let btnStyle = 'border-zinc-200 dark:border-zinc-700 hover:border-indigo-400 bg-white dark:bg-zinc-800 text-[#1c1917] dark:text-[#fafaf9]';
                        if (selected === optIdx) {
                          btnStyle = 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 font-semibold';
                        }
                        if (showQuizResults) {
                          if (optIdx === q.correctIndex) {
                            btnStyle = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                          } else if (selected === optIdx) {
                            btnStyle = 'border-rose-600 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 line-through';
                          }
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleOptionSelect(qIdx, optIdx)}
                            className={`p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${btnStyle}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {showQuizResults && q.explanation && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 pt-1 italic bg-zinc-100 dark:bg-zinc-900/50 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                        💡 {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-between pt-2">
                {showQuizResults ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">
                      Score: {quizScore} / {data.quiz.length} ({Math.round((quizScore / data.quiz.length) * 100)}%)
                    </span>
                    <button
                      onClick={() => {
                        setSelectedAnswers({});
                        setShowQuizResults(false);
                      }}
                      className="px-3 py-1 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Retry Quiz
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowQuizResults(true)}
                    disabled={Object.keys(selectedAnswers).length === 0}
                    className="w-full min-h-[38px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors shadow-xs"
                  >
                    Submit & Check Answers
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Key Concepts Mode */
            <div className="w-full space-y-3 my-auto max-w-lg">
              <h3 className="text-xs font-semibold text-[#78716c] dark:text-[#a8a29e] uppercase tracking-wider mb-2">
                Core Extracted Concepts
              </h3>
              {data?.keyConcepts?.map((concept, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafaf9] dark:bg-[#202023] text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 flex items-start gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] flex items-center justify-center shrink-0 font-semibold">
                    {idx + 1}
                  </span>
                  <span>{concept}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
