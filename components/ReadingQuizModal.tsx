import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Send,
  ChevronDown,
  ChevronUp,
  Link2,
  X,
} from 'lucide-react';
import type {
  Book,
  BookMetadata,
  EngagementLevel,
  InquiryMemoryEntry,
  InquiryStrategy,
  Note,
  Quote,
  QuizDebateTurn,
  QuizEvaluation,
  QuizQuestion,
  QuizQuestionCount,
  QuizSettings,
  Theme,
} from '../types';
import {
  buildQuizContextPayload,
  resolveEffectiveEngagementLevel,
  saveAdaptiveEngagementLevel,
  saveBookInquiryMemoryEntry,
} from '../utils/quizStorage';

interface ReadingQuizModalProps {
  book: Book;
  bookKey: string;
  bookQuotes: Quote[];
  bookNotes: Note[];
  allQuotes: Quote[];
  allNotes: Note[];
  otherBooks: BookMetadata[];
  notebookNotes: string;
  quizSettings: QuizSettings;
  questionCount: QuizQuestionCount;
  theme: Theme;
  onContinueToBook: () => void;
}

const STRATEGY_LABELS: Record<InquiryStrategy, string> = {
  interpretation: 'Interpretation',
  critical_thinking: 'Critical Thinking',
  application: 'Application',
  connection: 'Connection',
  reflection: 'Reflection',
  prediction: 'Prediction',
  problem_solving: 'Problem Solving',
  comprehension: 'Concept Check',
};

const LEVEL_LABELS: Record<EngagementLevel, string> = {
  exploration: 'Exploration',
  deeper_thinking: 'Deeper Thinking',
  intellectual_challenge: 'Challenge',
};

const NEXT_MOVE_LABELS: Record<string, string> = {
  follow_up: 'Going Deeper',
  counterargument: 'Counterargument',
  clarify: 'Clarification',
  connect: 'Connection',
  apply: 'Put to Practice',
  implication: 'Implication',
};

export const ReadingQuizModal: React.FC<ReadingQuizModalProps> = ({
  book,
  bookKey,
  bookQuotes,
  bookNotes,
  allQuotes,
  allNotes,
  otherBooks,
  notebookNotes,
  quizSettings,
  questionCount,
  theme,
  onContinueToBook,
}) => {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [conversation, setConversation] = useState<QuizDebateTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [isResponding, setIsResponding] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [showWhy, setShowWhy] = useState(false);
  const [sessionAsked, setSessionAsked] = useState<InquiryMemoryEntry[]>([]);
  const [effectiveLevel, setEffectiveLevel] = useState<EngagementLevel>(() =>
    resolveEffectiveEngagementLevel(quizSettings)
  );
  const [questionNumber, setQuestionNumber] = useState(1);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const hasInitializedRef = useRef(false);
  const isDark = theme.id === 'nocturne';

  const commitCurrentToMemory = useCallback(
    (q: QuizQuestion | null, turns: QuizDebateTurn[]) => {
      if (!q) return;
      const firstUserTurn = turns.find((t) => t.role === 'user')?.content;
      const entry: InquiryMemoryEntry = {
        questionPrompt: q.prompt,
        strategy: q.strategy,
        focusArea: q.focusArea,
        materialType: q.materialType,
        userTakeaway: firstUserTurn ? firstUserTurn.slice(0, 220) : undefined,
        timestamp: Date.now(),
      };
      saveBookInquiryMemoryEntry(bookKey, entry);
      return entry;
    },
    [bookKey]
  );

  const fetchNextQuestion = useCallback(
    async (priorInSession: InquiryMemoryEntry[], levelOverride?: EngagementLevel) => {
      setStatus('loading');
      setErrorMessage('');
      setEvalError('');
      setConversation([]);
      setDraft('');
      setShowWhy(false);

      try {
        const payload = buildQuizContextPayload({
          book,
          bookKey,
          bookQuotes,
          bookNotes,
          allQuotes,
          allNotes,
          otherBooks,
          notebookNotes,
          engagementLevel: levelOverride || effectiveLevel,
          sessionAsked: priorInSession,
        });

        const res = await fetch('/api/gemini/generate-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || 'Could not prepare a reading prompt right now.');
        }

        const nextQuestion: QuizQuestion | undefined = data?.question || data?.questions?.[0];
        if (!nextQuestion || !nextQuestion.prompt) {
          throw new Error('No prompt was returned for this reading session.');
        }

        setCurrentQuestion(nextQuestion);
        setStatus('ready');
      } catch (err: any) {
        setErrorMessage(err?.message || 'Unable to start the reading conversation.');
        setStatus('error');
      }
    },
    [
      book,
      bookKey,
      bookQuotes,
      bookNotes,
      allQuotes,
      allNotes,
      otherBooks,
      notebookNotes,
      effectiveLevel,
    ]
  );

  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    fetchNextQuestion([]);
  }, [fetchNextQuestion]);

  useEffect(() => {
    if (status === 'ready' && conversation.length === 0) {
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [status, conversation.length]);

  useEffect(() => {
    if (conversation.length > 0) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [conversation.length, isResponding]);

  const handleSubmitTurn = async () => {
    if (!currentQuestion || isResponding) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    setIsResponding(true);
    setEvalError('');

    const priorHistory = conversation.map((t) => ({
      role: t.role,
      content: t.content,
    }));

    try {
      const res = await fetch('/api/gemini/evaluate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: book.title,
          author: book.author,
          question: {
            prompt: currentQuestion.prompt,
            kind: currentQuestion.kind,
            strategy: currentQuestion.strategy,
            materialType: currentQuestion.materialType,
            purpose: currentQuestion.purpose,
            sourceSnippet: currentQuestion.sourceSnippet,
            relatedBookTitle: currentQuestion.relatedBookTitle,
            relatedBookSnippet: currentQuestion.relatedBookSnippet,
          },
          currentEngagementLevel: effectiveLevel,
          userAnswer: trimmed,
          history: priorHistory,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Could not respond to your answer right now.');
      }

      const evaluation: QuizEvaluation = {
        verdict: data.verdict,
        headline: data.headline,
        feedback: data.feedback,
        nextMove: data.nextMove,
        counterPerspective: data.counterPerspective,
        connectionNote: data.connectionNote,
        followUpQuestion: data.followUpQuestion,
        suggestedPoint: data.suggestedPoint,
        suggestedEngagementLevel: data.suggestedEngagementLevel,
      };

      const companionText = [
        evaluation.feedback,
        evaluation.suggestedPoint ? `Key clarification: ${evaluation.suggestedPoint}` : '',
        evaluation.counterPerspective ? `Another angle: ${evaluation.counterPerspective}` : '',
        evaluation.connectionNote ? `Connection: ${evaluation.connectionNote}` : '',
        evaluation.followUpQuestion ? evaluation.followUpQuestion : '',
      ]
        .filter(Boolean)
        .join(' ');

      const updatedTurns: QuizDebateTurn[] = [
        ...conversation,
        { role: 'user', content: trimmed },
        { role: 'model', content: companionText, evaluation },
      ];

      setConversation(updatedTurns);
      setDraft('');

      // Persist memory immediately after the first answered turn
      commitCurrentToMemory(currentQuestion, updatedTurns);

      // Quietly adapt engagement level when preference is set to auto
      if (
        quizSettings.engagementPreference === 'auto' &&
        evaluation.suggestedEngagementLevel &&
        evaluation.suggestedEngagementLevel !== effectiveLevel
      ) {
        setEffectiveLevel(evaluation.suggestedEngagementLevel);
        saveAdaptiveEngagementLevel(evaluation.suggestedEngagementLevel);
      }
    } catch (err: any) {
      setEvalError(err?.message || 'Unable to send your reply. Please try again.');
    } finally {
      setIsResponding(false);
    }
  };

  const handleNextQuestion = () => {
    const savedEntry = commitCurrentToMemory(currentQuestion, conversation);
    const updatedAsked = savedEntry ? [savedEntry, ...sessionAsked] : sessionAsked;
    setSessionAsked(updatedAsked);
    setQuestionNumber((n) => n + 1);
    fetchNextQuestion(updatedAsked, effectiveLevel);
  };

  const handleReturnToBook = () => {
    if (currentQuestion && conversation.length > 0) {
      commitCurrentToMemory(currentQuestion, conversation);
    }
    onContinueToBook();
  };

  const progressPct = Math.round((book.progress || 0) * 100);
  const userTurnCount = conversation.filter((t) => t.role === 'user').length;
  const hasAnswered = userTurnCount > 0;
  const canContinueThread = userTurnCount < 4;
  const suggestedLimitReached = questionNumber >= questionCount;

  const surfaceBg = isDark
    ? 'bg-[#141416] text-stone-100'
    : 'bg-[var(--color-surface)] text-[var(--color-primary-text)]';
  const cardBg = isDark
    ? 'bg-[#1b1b1e] border-stone-600'
    : 'bg-[var(--color-background)] border-black';
  const mutedText = isDark ? 'text-stone-400' : 'text-[var(--color-secondary-text)]';

  const getVerdictStyle = (verdict: QuizEvaluation['verdict']) => {
    if (verdict === 'correct') {
      return isDark
        ? {
            box: 'bg-emerald-950/50 border-emerald-500 text-emerald-50',
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
          }
        : {
            box: 'bg-emerald-50 border-emerald-800 text-emerald-950',
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />,
          };
    }
    if (verdict === 'partial') {
      return isDark
        ? {
            box: 'bg-amber-950/50 border-amber-500 text-amber-50',
            icon: <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />,
          }
        : {
            box: 'bg-amber-50 border-amber-800 text-amber-950',
            icon: <AlertCircle className="w-4 h-4 text-amber-800 shrink-0" />,
          };
    }
    if (verdict === 'incorrect') {
      return isDark
        ? {
            box: 'bg-rose-950/50 border-rose-500 text-rose-50',
            icon: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />,
          }
        : {
            box: 'bg-rose-50 border-rose-800 text-rose-950',
            icon: <AlertCircle className="w-4 h-4 text-rose-800 shrink-0" />,
          };
    }
    return isDark
      ? {
          box: 'bg-cyan-950/35 border-cyan-500/80 text-stone-100',
          icon: <MessageSquare className="w-4 h-4 text-cyan-300 shrink-0" />,
        }
      : {
          box: 'bg-[#F0FAFC] border-black text-stone-950',
          icon: <MessageSquare className="w-4 h-4 text-black shrink-0" />,
        };
  };

  return (
    <div
      className={`fixed inset-0 z-[1600] w-full h-[100dvh] ${surfaceBg} flex flex-col overflow-hidden animate-fade-in`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-companion-title"
    >
      {/* Header */}
      <div
        className={`border-b-4 ${
          isDark ? 'border-stone-600' : 'border-black'
        } shrink-0`}
      >
        <div className="w-full max-w-2xl mx-auto px-5 py-4 md:px-7 md:py-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className={`font-sans text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
              Reading Conversation · {progressPct}% read
              {currentQuestion?.materialType ? ` · ${currentQuestion.materialType}` : ''}
            </p>
            <h2
              id="reading-companion-title"
              className="font-serif text-lg md:text-xl font-bold leading-tight truncate mt-0.5"
            >
              {book.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleReturnToBook}
            aria-label="Close"
            title="Close"
            className={`shrink-0 w-10 h-10 flex items-center justify-center border-2 transition-colors ${
              isDark
                ? 'border-stone-500 text-stone-200 hover:bg-stone-800'
                : 'border-black bg-white text-black hover:bg-black/5'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="overflow-y-auto flex-1">
        <div className="w-full max-w-2xl mx-auto px-5 py-6 md:px-7 md:py-8 space-y-5">
          {status === 'loading' && (
            <div className="py-12 flex flex-col items-center text-center gap-4">
              <div
                className={`w-10 h-10 border-4 ${
                  isDark ? 'border-stone-600 border-t-cyan-400' : 'border-black/20 border-t-black'
                } rounded-full animate-spin`}
              />
              <div className="space-y-1.5 max-w-sm">
                <p className="font-serif text-lg font-bold">
                  {questionNumber === 1
                    ? 'Finding something worth discussing'
                    : 'Looking for a fresh angle'}
                </p>
                <p className={`font-sans text-xs ${mutedText} leading-relaxed`}>
                  Weighing what you’ve read so far
                  {bookQuotes.length > 0 || bookNotes.length > 0
                    ? ', your highlights, and your notes'
                    : ''}
                  {allQuotes.length > bookQuotes.length ? ' — and checking your library for connections' : ''}.
                </p>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="py-8 flex flex-col items-center text-center gap-5">
              <AlertCircle className={`w-9 h-9 ${isDark ? 'text-amber-400' : 'text-amber-700'}`} />
              <div className="space-y-1.5 max-w-md">
                <p className="font-serif text-lg font-bold">Couldn’t start the conversation</p>
                <p className={`font-sans text-xs ${mutedText} leading-relaxed`}>{errorMessage}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fetchNextQuestion(sessionAsked, effectiveLevel)}
                  className="px-4 py-2.5 border-2 border-black bg-yellow-300 text-black font-sans text-xs font-extrabold uppercase tracking-wider shadow-[3px_3px_0_black] hover:bg-yellow-200 transition-all flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={handleReturnToBook}
                  className={`px-4 py-2.5 border-2 font-sans text-xs font-extrabold uppercase tracking-wider transition-all ${
                    isDark
                      ? 'border-stone-500 text-stone-200 hover:bg-stone-800'
                      : 'border-black bg-white text-black hover:bg-black/5'
                  }`}
                >
                  Open Book
                </button>
              </div>
            </div>
          )}

          {status === 'ready' && currentQuestion && (
            <>
              {/* Quiet metadata & Why button */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`font-sans text-[11px] font-bold uppercase tracking-wider ${mutedText}`}
                >
                  {STRATEGY_LABELS[currentQuestion.strategy] || 'Inquiry'} ·{' '}
                  {currentQuestion.focusArea} · {LEVEL_LABELS[effectiveLevel]}
                </p>
                {(currentQuestion.purpose || currentQuestion.whyAsked) && (
                  <button
                    type="button"
                    onClick={() => setShowWhy((v) => !v)}
                    className={`font-sans text-[11px] font-bold ${mutedText} hover:underline flex items-center gap-1 whitespace-nowrap`}
                  >
                    Why this question?
                    {showWhy ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {showWhy && (
                <div className={`border ${isDark ? 'border-stone-600 bg-stone-900/60' : 'border-black/25 bg-black/[0.03]'} p-3.5 space-y-1.5 font-sans text-xs leading-relaxed`}>
                  <p>
                    <span className="font-bold">Goal:</span> {currentQuestion.purpose}
                  </p>
                  {currentQuestion.whyAsked && (
                    <p className={mutedText}>{currentQuestion.whyAsked}</p>
                  )}
                </div>
              )}

              {/* Grounding Snippet(s) */}
              {(currentQuestion.sourceSnippet || currentQuestion.relatedBookTitle) && (
                <div className="space-y-2.5">
                  {currentQuestion.sourceSnippet && (
                    <div className={`border-2 ${cardBg} p-4`}>
                      <p
                        className={`font-sans text-[11px] font-bold uppercase tracking-wider ${mutedText} mb-1`}
                      >
                        {currentQuestion.sourceLabel || 'From your reading'}
                      </p>
                      <p className="font-serif italic text-sm leading-relaxed opacity-90">
                        “{currentQuestion.sourceSnippet}”
                      </p>
                    </div>
                  )}

                  {currentQuestion.relatedBookTitle && (
                    <div
                      className={`border-2 ${
                        isDark
                          ? 'bg-cyan-950/25 border-cyan-500/60'
                          : 'bg-cyan-50/70 border-black'
                      } p-3.5`}
                    >
                      <p
                        className={`font-sans text-[11px] font-bold uppercase tracking-wider ${mutedText} mb-1 flex items-center gap-1.5`}
                      >
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                        Connected with {currentQuestion.relatedBookTitle}
                      </p>
                      {currentQuestion.relatedBookSnippet && (
                        <p className="font-serif italic text-sm leading-relaxed opacity-90">
                          “{currentQuestion.relatedBookSnippet}”
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Primary Prompt */}
              <p
                className="font-serif text-xl md:text-[23px] leading-snug font-normal"
                style={{ textWrap: 'balance' }}
              >
                {currentQuestion.prompt}
              </p>

              {/* Conversation Thread */}
              {conversation.length > 0 && (
                <div className="space-y-3.5 pt-2">
                  {conversation.map((turn, idx) => {
                    if (turn.role === 'user') {
                      return (
                        <div key={`turn-${idx}`} className={`border-2 ${cardBg} p-4`}>
                          <p
                            className={`font-sans text-[11px] font-bold uppercase tracking-wider ${mutedText} mb-1`}
                          >
                            You
                          </p>
                          <p className="font-sans text-sm leading-relaxed whitespace-pre-wrap">
                            {turn.content}
                          </p>
                        </div>
                      );
                    }

                    const ev = turn.evaluation;
                    if (!ev) return null;
                    const style = getVerdictStyle(ev.verdict);
                    const moveLabel = ev.nextMove ? NEXT_MOVE_LABELS[ev.nextMove] : undefined;

                    return (
                      <div key={`turn-${idx}`} className={`border-2 p-4 md:p-5 space-y-3 ${style.box}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {style.icon}
                            <p className="font-sans text-xs font-extrabold uppercase tracking-wide">
                              {ev.headline}
                            </p>
                          </div>
                          {moveLabel && (
                            <span className="font-sans text-[11px] font-bold opacity-75">
                              {moveLabel}
                            </span>
                          )}
                        </div>

                        <p className="font-sans text-sm leading-relaxed">{ev.feedback}</p>

                        {ev.suggestedPoint && (
                          <div className="pt-2.5 border-t border-current/15">
                            <p className="font-sans text-[11px] font-extrabold uppercase tracking-wider opacity-80 mb-1">
                              Clarification
                            </p>
                            <p className="font-sans text-sm leading-relaxed">{ev.suggestedPoint}</p>
                          </div>
                        )}

                        {ev.counterPerspective && (
                          <div className="pt-2.5 border-t border-current/15">
                            <p className="font-sans text-[11px] font-extrabold uppercase tracking-wider opacity-80 mb-1">
                              Another Angle
                            </p>
                            <p className="font-sans text-sm leading-relaxed">
                              {ev.counterPerspective}
                            </p>
                          </div>
                        )}

                        {ev.connectionNote && (
                          <div className="pt-2.5 border-t border-current/15">
                            <p className="font-sans text-[11px] font-extrabold uppercase tracking-wider opacity-80 mb-1">
                              Broader Connection
                            </p>
                            <p className="font-sans text-sm leading-relaxed">{ev.connectionNote}</p>
                          </div>
                        )}

                        {ev.followUpQuestion && idx === conversation.length - 1 && (
                          <p className="font-serif italic text-base pt-2.5 border-t border-current/15 leading-snug">
                            {ev.followUpQuestion}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Composer */}
              {(!hasAnswered || canContinueThread) && (
                <div className="space-y-3 pt-1">
                  <textarea
                    ref={inputRef}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitTurn();
                      }
                    }}
                    rows={hasAnswered ? 2 : 4}
                    placeholder={
                      hasAnswered
                        ? 'Reply to continue the thread, push back, or clarify your view...'
                        : currentQuestion.kind === 'check'
                        ? 'Work through your reasoning or answer here...'
                        : 'Share how you see it — explain your reasoning, doubts, or connections...'
                    }
                    className={`w-full border-2 p-3.5 font-sans text-sm leading-relaxed resize-y focus:outline-none ${
                      isDark
                        ? 'bg-[#0f0f11] border-stone-500 text-stone-100 placeholder:text-stone-500 focus:border-cyan-400'
                        : 'bg-white border-black text-black placeholder:text-stone-400 focus:ring-2 focus:ring-black/15'
                    }`}
                  />

                  {evalError && (
                    <p
                      className={`font-sans text-xs font-bold ${
                        isDark ? 'text-rose-400' : 'text-rose-700'
                      }`}
                    >
                      {evalError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className={`font-sans text-[11px] ${mutedText}`}>
                      {hasAnswered
                        ? `Ctrl+Enter to reply · Prompt ${questionNumber} of up to ${questionCount}`
                        : currentQuestion.kind === 'check'
                        ? 'Accuracy checked against the text'
                        : 'Open discussion · No single right answer'}
                    </span>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {!hasAnswered && (
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          disabled={isResponding}
                          className={`px-3.5 py-2.5 border-2 font-sans text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                            isDark
                              ? 'border-stone-600 text-stone-300 hover:bg-stone-800'
                              : 'border-black/30 text-[var(--color-secondary-text)] hover:border-black hover:text-black'
                          }`}
                        >
                          Different Angle
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!draft.trim() || isResponding}
                        onClick={handleSubmitTurn}
                        className={`px-5 py-2.5 border-2 border-black font-sans text-xs font-extrabold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                          !draft.trim() || isResponding
                            ? 'bg-stone-300 text-stone-600 cursor-not-allowed'
                            : hasAnswered
                            ? 'bg-cyan-400 text-black shadow-[3px_3px_0_black] hover:bg-cyan-300 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none'
                            : 'bg-yellow-300 text-black shadow-[4px_4px_0_black] hover:bg-yellow-200 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none'
                        }`}
                      >
                        {hasAnswered && <Send className="w-3.5 h-3.5" />}
                        {isResponding
                          ? 'Thinking...'
                          : hasAnswered
                          ? 'Reply'
                          : 'Share Thoughts'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Reader-controlled navigation after answering */}
              {hasAnswered && (
                <div
                  className={`pt-4 mt-2 border-t-2 ${
                    isDark ? 'border-stone-700' : 'border-black/15'
                  } flex flex-wrap items-center justify-between gap-3`}
                >
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className={`px-4 py-2.5 border-2 font-sans text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      suggestedLimitReached
                        ? isDark
                          ? 'border-stone-500 text-stone-200 hover:bg-stone-800'
                          : 'border-black bg-white text-black hover:bg-black/5'
                        : 'border-black bg-yellow-300 text-black shadow-[3px_3px_0_black] hover:bg-yellow-200 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none'
                    }`}
                  >
                    {suggestedLimitReached ? 'One More Question' : 'Next Question'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleReturnToBook}
                    className="px-5 py-2.5 border-2 border-black bg-cyan-400 text-black font-sans text-xs font-extrabold uppercase tracking-wider shadow-[3px_3px_0_black] hover:bg-cyan-300 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Continue Reading
                  </button>
                </div>
              )}

              <div ref={bottomAnchorRef} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReadingQuizModal;
