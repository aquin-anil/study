import React, { useEffect, useState } from 'react';
import {
  BrainCircuit,
  Calendar,
  Check,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { EmptyState, MetadataLine, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import type { FlashcardDeck, QuizItem, QuizQuestionItem, StudyNote } from '../types/studora';
import { ALLOWED_BOARDS, ALLOWED_CLASSES, ALLOWED_SUBJECTS } from '../utils/studoraLogic';

// --- 1. FLASHCARDS PAGE ---
export function FlashcardsPage() {
  const { apiFetch, user, navigate, showToast } = useApp();
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDeck, setActiveDeck] = useState<FlashcardDeck | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'Class 12');
  const [board, setBoard] = useState(user?.board || 'Kerala State');
  const [cardsDraft, setCardsDraft] = useState([
    { front: '', back: '', hint: '' },
    { front: '', back: '', hint: '' },
  ]);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ decks: FlashcardDeck[] }>('/api/flashcards')
      .then((d) => setDecks(d.decks || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [apiFetch, showToast]);

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    const validCards = cardsDraft.filter((c) => c.front.trim() && c.back.trim());
    if (validCards.length === 0) {
      showToast('Add at least one complete flashcard.', 'error');
      return;
    }
    try {
      const res = await apiFetch<{ deck: FlashcardDeck }>('/api/flashcards', {
        method: 'POST',
        body: JSON.stringify({ title, subject, classLevel, board, cards: validCards }),
      });
      setDecks((prev) => [res.deck, ...prev]);
      setShowCreate(false);
      setTitle('');
      setCardsDraft([{ front: '', back: '', hint: '' }]);
      showToast('Flashcard deck saved! +15 XP earned.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const markMastered = async (cardId: number) => {
    if (!user) return;
    try {
      await apiFetch(`/api/flashcards/cards/${cardId}/master`, { method: 'POST' });
      showToast('Card marked mastered!', 'success');
      if (activeDeck && cardIndex < activeDeck.cards.length - 1) {
        setCardIndex((i) => i + 1);
        setFlipped(false);
        setShowHint(false);
      }
    } catch {
      // ignore
    }
  };

  return (
    <WorkspaceShell title="Flashcards" breadcrumb="Study Suite / Active Recall">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Practice definitions, equations, and reactions with active recall decks.
          </p>
          <button
            type="button"
            onClick={() => (user ? setShowCreate((v) => !v) : navigate('/login'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Close Builder' : 'New Flashcard Deck'}</span>
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreateDeck}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="font-semibold text-slate-900 dark:text-white">Create Flashcard Deck</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Deck Title"
                className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_BOARDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              {cardsDraft.map((c, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder={`Card ${idx + 1} Front (Question / Term)`}
                    value={c.front}
                    onChange={(e) => {
                      const next = [...cardsDraft];
                      next[idx].front = e.target.value;
                      setCardsDraft(next);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Back (Answer / Formula)"
                    value={c.back}
                    onChange={(e) => {
                      const next = [...cardsDraft];
                      next[idx].back = e.target.value;
                      setCardsDraft(next);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Hint (Optional)"
                    value={c.hint}
                    onChange={(e) => {
                      const next = [...cardsDraft];
                      next[idx].hint = e.target.value;
                      setCardsDraft(next);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setCardsDraft((prev) => [...prev, { front: '', back: '', hint: '' }])}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                + Add another card
              </button>
            </div>
            <div className="flex justify-end gap-2">
              <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white">
                Save Deck
              </button>
            </div>
          </form>
        )}

        {activeDeck ? (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setActiveDeck(null);
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                ← All Flashcard Decks
              </button>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                Card {cardIndex + 1} / {activeDeck.cards.length}
              </span>
            </div>

            {activeDeck.cards[cardIndex] && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 min-h-[260px] flex flex-col justify-between shadow-sm">
                <MetadataLine items={[activeDeck.title, flipped ? 'Answer' : 'Prompt']} />

                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="my-6 text-center text-lg sm:text-xl font-semibold text-slate-900 dark:text-white leading-relaxed"
                >
                  {flipped ? activeDeck.cards[cardIndex].back : activeDeck.cards[cardIndex].front}
                </button>

                {showHint && activeDeck.cards[cardIndex].hint && !flipped && (
                  <p className="text-xs text-center text-indigo-600 dark:text-indigo-400 mb-3">
                    Hint: {activeDeck.cards[cardIndex].hint}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFlipped((f) => !f)}
                      className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white"
                    >
                      {flipped ? 'Show Question' : 'Flip Answer'}
                    </button>
                    {activeDeck.cards[cardIndex].hint && (
                      <button
                        type="button"
                        onClick={() => setShowHint((h) => !h)}
                        className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                      >
                        Hint
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cardIndex === 0}
                      onClick={() => {
                        setCardIndex((i) => i - 1);
                        setFlipped(false);
                        setShowHint(false);
                      }}
                      className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => markMastered(activeDeck.cards[cardIndex].id)}
                      className="px-3 py-2 rounded-lg text-xs font-medium bg-emerald-600 text-white"
                    >
                      Got It
                    </button>
                    <button
                      type="button"
                      disabled={cardIndex >= activeDeck.cards.length - 1}
                      onClick={() => {
                        setCardIndex((i) => i + 1);
                        setFlipped(false);
                        setShowHint(false);
                      }}
                      className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : decks.length === 0 ? (
          <EmptyState
            title="No flashcard decks yet"
            description="Create your first flashcard deck or generate one from your notes with the AI Study Assistant."
            actionLabel="Create Deck"
            onAction={() => setShowCreate(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {decks.map((deck) => (
              <div
                key={deck.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <MetadataLine
                    items={[deck.subject, deck.classLevel, deck.board, `${deck.cards.length} cards`]}
                  />
                  <h3 className="mt-2 font-semibold text-slate-900 dark:text-white">{deck.title}</h3>
                </div>
                <button
                  type="button"
                  disabled={deck.cards.length === 0}
                  onClick={() => {
                    setActiveDeck(deck);
                    setCardIndex(0);
                    setFlipped(false);
                    setShowHint(false);
                  }}
                  className="w-full py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40"
                >
                  Study Deck
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}

// --- 2. QUIZZES PAGE ---
export function QuizzesPage() {
  const { apiFetch, user, navigate, showToast } = useApp();
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<QuizItem | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [evaluation, setEvaluation] = useState<any>(null);

  const [showBuilder, setShowBuilder] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [board, setBoard] = useState(user?.board || 'Kerala State');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'Class 12');
  const [questionsDraft, setQuestionsDraft] = useState<QuizQuestionItem[]>([
    { id: 'q1', question: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' },
  ]);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ quizzes: QuizItem[]; attempts: any[] }>('/api/quizzes')
      .then((d) => {
        setQuizzes(d.quizzes || []);
        setAttempts(d.attempts || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [apiFetch, showToast]);

  const startQuiz = (quiz: QuizItem) => {
    setActiveQuiz(quiz);
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setEvaluation(null);
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ attempt: any; evaluation: any }>(`/api/quizzes/${activeQuiz.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setEvaluation(res.evaluation);
      setAttempts((prev) => [res.attempt, ...prev]);
      showToast(`Scored ${res.evaluation.score}/${res.evaluation.total} (+${res.evaluation.xpEarned} XP)`, 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    const valid = questionsDraft.filter((q) => q.question.trim() && q.options.every((o) => o.trim()));
    if (valid.length === 0) {
      showToast('Complete at least one MCQ question with 4 options.', 'error');
      return;
    }
    try {
      const res = await apiFetch<{ quiz: QuizItem }>('/api/quizzes', {
        method: 'POST',
        body: JSON.stringify({ title, subject, classLevel, board, questions: valid }),
      });
      setQuizzes((prev) => [res.quiz, ...prev]);
      setShowBuilder(false);
      setTitle('');
      showToast('Practice quiz published! +20 XP earned.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WorkspaceShell title="MCQ Quizzes & Practice Tests" breadcrumb="Study Suite / Practice">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Test chapter readiness with timed MCQ practice tests and immediate answer explanations.
          </p>
          <button
            type="button"
            onClick={() => (user ? setShowBuilder((v) => !v) : navigate('/login'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Plus className="w-4 h-4" />
            <span>{showBuilder ? 'Close Maker' : 'Create MCQ Quiz'}</span>
          </button>
        </div>

        {showBuilder && (
          <form
            onSubmit={handleSaveQuiz}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="font-semibold text-slate-900 dark:text-white">Interactive MCQ Quiz Maker</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Quiz Title"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_BOARDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {questionsDraft.map((q, qIdx) => (
              <div key={q.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <input
                  type="text"
                  required
                  value={q.question}
                  onChange={(e) => {
                    const next = [...questionsDraft];
                    next[qIdx].question = e.target.value;
                    setQuestionsDraft(next);
                  }}
                  placeholder={`Question ${qIdx + 1}`}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        checked={q.correctIndex === oIdx}
                        onChange={() => {
                          const next = [...questionsDraft];
                          next[qIdx].correctIndex = oIdx;
                          setQuestionsDraft(next);
                        }}
                        aria-label={`Mark option ${oIdx + 1} correct`}
                      />
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) => {
                          const next = [...questionsDraft];
                          next[qIdx].options[oIdx] = e.target.value;
                          setQuestionsDraft(next);
                        }}
                        placeholder={`Option ${oIdx + 1}`}
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
                      />
                    </div>
                  ))}
                </div>
                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) => {
                    const next = [...questionsDraft];
                    next[qIdx].explanation = e.target.value;
                    setQuestionsDraft(next);
                  }}
                  placeholder="Answer explanation (shown after submission)"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
              </div>
            ))}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setQuestionsDraft((prev) => [
                    ...prev,
                    { id: `q${prev.length + 1}`, question: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' },
                  ])
                }
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                + Add Question
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white">
                Publish Quiz
              </button>
            </div>
          </form>
        )}

        {activeQuiz ? (
          <div className="max-w-3xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <MetadataLine items={[activeQuiz.subject, activeQuiz.classLevel, activeQuiz.board]} />
                <h2 className="mt-1 text-xl font-bold font-display">{activeQuiz.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuiz(null)}
                className="text-xs text-slate-500 hover:underline"
              >
                Exit Quiz
              </button>
            </div>

            {evaluation && (
              <div className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-indigo-900 dark:text-indigo-200">
                    Score: {evaluation.score} / {evaluation.total} ({evaluation.percentage}%)
                  </p>
                  <p className="text-xs text-indigo-700 dark:text-indigo-300">
                    +{evaluation.xpEarned} XP awarded
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startQuiz(activeQuiz)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white"
                >
                  Retake
                </button>
              </div>
            )}

            <div className="space-y-6">
              {activeQuiz.questions.map((q, qIdx) => {
                const resItem = evaluation?.results?.[qIdx];
                return (
                  <div key={q.id || qIdx} className="space-y-2.5 pb-5 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                    <p className="font-medium text-sm text-slate-900 dark:text-white">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const chosen = answers[qIdx] === oIdx;
                        const isCorrectOpt = evaluation && q.correctIndex === oIdx;
                        const isWrongChosen = evaluation && chosen && q.correctIndex !== oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={Boolean(evaluation)}
                            onClick={() => {
                              const next = [...answers];
                              next[qIdx] = oIdx;
                              setAnswers(next);
                            }}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                              isCorrectOpt
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                                : isWrongChosen
                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200'
                                : chosen
                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100'
                                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {resItem && q.explanation && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                        Explanation: {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {!evaluation && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={submitQuiz}
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Submit Answers
                </button>
              </div>
            )}
          </div>
        ) : loading ? (
          <SkeletonCard />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((qz) => (
              <div
                key={qz.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <MetadataLine
                    items={[qz.subject, qz.classLevel, qz.board, `${qz.questions.length} MCQs`]}
                  />
                  <h3 className="mt-2 font-semibold text-slate-900 dark:text-white">{qz.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">Time limit: {qz.timeLimitMins} mins</p>
                </div>
                <button
                  type="button"
                  onClick={() => startQuiz(qz)}
                  className="w-full py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Start Practice Test
                </button>
              </div>
            ))}
          </div>
        )}

        {attempts.length > 0 && !activeQuiz && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="font-semibold text-sm mb-3">Recent Quiz Attempts</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {attempts.slice(0, 5).map((a) => (
                <div key={a.id} className="py-2 flex items-center justify-between tabular-nums">
                  <span>Quiz #{a.quizId}</span>
                  <span className="font-mono font-medium">
                    {a.score} / {a.total}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </WorkspaceShell>
  );
}

// --- 3. STUDY PLANNER PAGE ---
export function StudyPlannerPage() {
  const { apiFetch, user, authLoading, navigate, showToast } = useApp();
  const [tasks, setTasks] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [goal, setGoal] = useState<any>({ dailyTargetMinutes: 90, completedMinutesToday: 0, streakDays: 1 });
  const [progress, setProgress] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Pomodoro state
  const [pomodoroMode, setPomodoroMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Forms
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('Physics');
  const [taskDate, setTaskDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [taskType, setTaskType] = useState<'todo' | 'revision'>('todo');

  const [examTitle, setExamTitle] = useState('');
  const [examSubject, setExamSubject] = useState('Physics');
  const [examDate, setExamDate] = useState('');

  const [progSubject, setProgSubject] = useState('Physics');
  const [progTotal, setProgTotal] = useState(14);
  const [progRevised, setProgRevised] = useState(5);

  const loadPlanner = () => {
    setLoading(true);
    apiFetch<any>('/api/planner')
      .then((d) => {
        setTasks(d.tasks || []);
        setExams(d.exams || []);
        setGoal(d.goal || { dailyTargetMinutes: 90, completedMinutesToday: 0, streakDays: 1 });
        setProgress(d.progress || []);
        setMetrics(d.metrics || null);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && user) loadPlanner();
    else if (!authLoading) setLoading(false);
  }, [authLoading, user]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          showToast(
            pomodoroMode === 'focus' ? 'Focus session complete! Log your 25 minutes.' : 'Break finished!',
            'success'
          );
          return pomodoroMode === 'focus' ? 5 * 60 : 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, pomodoroMode, showToast]);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Study Planner" breadcrumb="Study Suite">
        <EmptyState
          title="Sign in to save your study planner & exam countdowns"
          description="Use the Pomodoro focus timer, daily study goals, to-do list, and syllabus revision tracker."
          actionLabel="Sign In"
          onAction={() => navigate('/login')}
        />
      </WorkspaceShell>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/planner/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: taskTitle, subject: taskSubject, dueDate: taskDate, taskType }),
      });
      setTaskTitle('');
      loadPlanner();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const toggleTask = async (id: number) => {
    try {
      await apiFetch(`/api/planner/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({}) });
      loadPlanner();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const deleteTask = async (id: number) => {
    try {
      await apiFetch(`/api/planner/tasks/${id}`, { method: 'DELETE' });
      loadPlanner();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const addExam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/planner/exams', {
        method: 'POST',
        body: JSON.stringify({ title: examTitle, subject: examSubject, examDate }),
      });
      setExamTitle('');
      setExamDate('');
      loadPlanner();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const logFocusMinutes = async (minutes: number) => {
    try {
      const res = await apiFetch<{ goal: any }>('/api/planner/goals', {
        method: 'PATCH',
        body: JSON.stringify({ addMinutes: minutes }),
      });
      setGoal(res.goal);
      showToast(`Logged +${minutes} study minutes to today's goal.`, 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const saveSubjectProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/planner/progress', {
        method: 'POST',
        body: JSON.stringify({
          subject: progSubject,
          chaptersTotal: progTotal,
          chaptersRevised: progRevised,
          confidenceScore: Math.round((progRevised / Math.max(1, progTotal)) * 100),
        }),
      });
      showToast('Subject revision progress saved.', 'success');
      loadPlanner();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WorkspaceShell title="Study Planner & Focus Suite" breadcrumb="Study Suite / Planner">
      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="space-y-6">
          {/* Top Row: Pomodoro + Daily Goal + Overall Revision */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>Pomodoro Focus Timer</span>
                </h2>
                <div className="flex gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPomodoroMode('focus');
                      setTimerRunning(false);
                      setSecondsLeft(25 * 60);
                    }}
                    className={`px-2 py-1 rounded ${pomodoroMode === 'focus' ? 'bg-white dark:bg-slate-900 shadow-xs' : ''}`}
                  >
                    25m Focus
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPomodoroMode('break');
                      setTimerRunning(false);
                      setSecondsLeft(5 * 60);
                    }}
                    className={`px-2 py-1 rounded ${pomodoroMode === 'break' ? 'bg-white dark:bg-slate-900 shadow-xs' : ''}`}
                  >
                    5m Break
                  </button>
                </div>
              </div>

              <p className="my-5 text-center text-5xl font-mono font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {mins}:{secs}
              </p>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white"
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{timerRunning ? 'Pause' : 'Start'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(pomodoroMode === 'focus' ? 25 * 60 : 5 * 60);
                  }}
                  aria-label="Reset timer"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => logFocusMinutes(25)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  + Log 25m
                </button>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-semibold text-sm text-slate-900 dark:text-white">Daily Learning Goal</h2>
                <p className="mt-3 text-3xl font-bold font-display tabular-nums">
                  {goal.completedMinutesToday} / {goal.dailyTargetMinutes} min
                </p>
                <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((goal.completedMinutesToday / Math.max(1, goal.dailyTargetMinutes)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-500 tabular-nums">
                Current study streak: {goal.streakDays} day(s) · Syllabus revised: {metrics?.overallRevisionPercent ?? 0}%
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <h2 className="font-semibold text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Exam Countdowns</span>
              </h2>
              <form onSubmit={addExam} className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Exam name"
                  className="col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <button type="submit" className="rounded-lg bg-indigo-600 text-white text-xs font-medium py-1.5">
                  Add Exam
                </button>
              </form>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-32 overflow-y-auto">
                {(metrics?.upcomingExams || []).map((ex: any, i: number) => (
                  <div key={i} className="py-1.5 flex items-center justify-between text-xs tabular-nums">
                    <span className="truncate font-medium">{ex.title}</span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400 shrink-0">{ex.daysRemaining}d left</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Bottom Row: To-Do / Revision Tasks & Subject Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h3 className="font-semibold text-slate-900 dark:text-white">To-Do & Revision Checklist</h3>
              <form onSubmit={addTask} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Task or chapter to revise..."
                  className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as any)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs"
                >
                  <option value="todo">To-Do</option>
                  <option value="revision">Revision</option>
                </select>
                <button type="submit" className="rounded-lg bg-indigo-600 text-white text-sm font-medium py-2">
                  Add Task
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {tasks.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">No tasks scheduled yet.</p>
                ) : (
                  tasks.map((t) => (
                    <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTask(t.id)}
                        className="flex items-center gap-3 text-left min-w-0"
                      >
                        <span
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                            t.completed
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {t.completed && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <p className={`text-sm truncate ${t.completed ? 'line-through text-slate-400' : ''}`}>
                            {t.title}
                          </p>
                          <MetadataLine items={[t.taskType, t.subject, t.dueDate]} />
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(t.id)}
                        aria-label={`Delete ${t.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h3 className="font-semibold text-slate-900 dark:text-white">Subject-wise Syllabus Progress</h3>
              <form onSubmit={saveSubjectProgress} className="grid grid-cols-3 gap-2">
                <select
                  value={progSubject}
                  onChange={(e) => setProgSubject(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs"
                >
                  {ALLOWED_SUBJECTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={progRevised}
                  onChange={(e) => setProgRevised(Number(e.target.value))}
                  aria-label="Chapters revised"
                  placeholder="Done"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={progTotal}
                  onChange={(e) => setProgTotal(Number(e.target.value))}
                  aria-label="Total chapters"
                  placeholder="Total"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs tabular-nums"
                />
                <button type="submit" className="col-span-3 rounded-lg bg-indigo-600 text-white text-xs font-medium py-2">
                  Update Subject Progress
                </button>
              </form>

              <div className="space-y-3 pt-2">
                {progress.map((sp) => {
                  const pct = Math.round((sp.chaptersRevised / Math.max(1, sp.chaptersTotal)) * 100);
                  return (
                    <div key={sp.id} className="space-y-1">
                      <div className="flex justify-between text-xs tabular-nums">
                        <span className="font-medium">{sp.subject}</span>
                        <span className="text-slate-500">
                          {sp.chaptersRevised}/{sp.chaptersTotal} chapters ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-indigo-600" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}

// --- 4. AI STUDY ASSISTANT PAGE ---
export function AiAssistantPage() {
  const { apiFetch, user, authLoading, navigate, showToast } = useApp();
  const initialNoteId = (() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('noteId') || '';
  })();

  const [mode, setMode] = useState('explain');
  const [language, setLanguage] = useState(user?.preferredLanguage === 'Malayalam' ? 'Malayalam' : 'English');
  const [board, setBoard] = useState(user?.board || 'Kerala State');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'Class 12');
  const [subject, setSubject] = useState('Physics');
  const [noteId, setNoteId] = useState(initialNoteId);
  const [notesList, setNotesList] = useState<StudyNote[]>([]);
  const [sourceText, setSourceText] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    apiFetch<{ notes: StudyNote[] }>('/api/notes?limit=25')
      .then((d) => setNotesList(d.notes || []))
      .catch(() => null);
  }, [apiFetch]);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="AI Study Assistant" breadcrumb="Study Suite / AI Tutor">
        <EmptyState
          title="Sign in to use the optional AI Study Assistant"
          description="Explain concepts in English or Malayalam, summarize notes, and generate flashcards or practice quizzes."
          actionLabel="Sign In"
          onAction={() => navigate('/login')}
        />
      </WorkspaceShell>
    );
  }

  const runAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ result: any }>('/api/ai/assist', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          language,
          board,
          classLevel,
          subject,
          prompt,
          sourceText,
          noteId: noteId ? Number(noteId) : undefined,
        }),
      });
      setResult(res.result);
    } catch (err: any) {
      setError(err.message || 'Could not generate response.');
    } finally {
      setLoading(false);
    }
  };

  const saveGeneratedFlashcards = async () => {
    if (!result?.flashcards?.length) return;
    try {
      await apiFetch('/api/flashcards', {
        method: 'POST',
        body: JSON.stringify({
          title: `AI Deck: ${subject} (${board})`,
          subject,
          classLevel,
          board,
          cards: result.flashcards,
        }),
      });
      showToast('Flashcards saved to your Flashcards library!', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const saveGeneratedQuiz = async () => {
    if (!result?.quizQuestions?.length) return;
    try {
      await apiFetch('/api/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: `AI Practice Quiz: ${subject}`,
          subject,
          classLevel,
          board,
          questions: result.quizQuestions,
        }),
      });
      showToast('Practice quiz saved to Quizzes!', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WorkspaceShell title="AI Study Assistant" breadcrumb="Study Suite / Bilingual English & Malayalam">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={runAssistant}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-indigo-600" />
              <span>Study Assistant</span>
            </h2>
            <div className="flex gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
              {(['English', 'Malayalam'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    language === lang ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ai-mode" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Study Task
            </label>
            <select
              id="ai-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="explain">Explain Difficult Concept Simply</option>
              <option value="summarize">Summarize Study Material</option>
              <option value="revision_notes">Generate Revision Notes</option>
              <option value="flashcards">Create Flashcards from Notes</option>
              <option value="quiz">Generate Practice Quiz</option>
              <option value="explain_mistake">Explain Mistake with Step-by-Step Hints</option>
              <option value="chapter_guide">Chapter-wise Revision Guide</option>
              <option value="ask_document">Answer Question Using Attached Note</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="Board"
              value={board}
              onChange={(e) => setBoard(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs"
            >
              {ALLOWED_BOARDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <select
              aria-label="Class"
              value={classLevel}
              onChange={(e) => setClassLevel(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs"
            >
              {ALLOWED_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs"
            >
              {ALLOWED_SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ai-note" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Attach a Studora Note (Optional Source Grounding)
            </label>
            <select
              id="ai-note"
              value={noteId}
              onChange={(e) => setNoteId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="">None (General curriculum mode)</option>
              {notesList.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title.slice(0, 60)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ai-source" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Paste Study Material or Attempted Solution (Optional)
            </label>
            <textarea
              id="ai-source"
              rows={3}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste paragraph from your notes or your wrong answer step..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ai-prompt" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Your Question or Topic
            </label>
            <textarea
              id="ai-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Explain total internal reflection with a simple everyday example"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
          >
            {loading ? 'Thinking...' : 'Generate Study Help'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 p-4 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {!result && !loading && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
              <p className="font-semibold text-slate-900 dark:text-white">Source-Aware AI Study Companion</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Studora separates facts extracted directly from your attached notes from general curriculum explanations—never pretending a general answer came from a textbook.
              </p>
            </div>
          )}

          {loading && <SkeletonCard />}

          {result && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                  Source Check: {result.sourceStatus || 'Separated source-grounded facts from general explanation'}
                </p>

                {Array.isArray(result.sourceBasedPoints) && result.sourceBasedPoints.length > 0 ? (
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      From Your Provided Note / Source Material
                    </h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 dark:text-slate-200">
                      {result.sourceBasedPoints.map((pt: string, idx: number) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-500">
                    No uploaded source text was cited for this answer. The explanation below is general curriculum guidance.
                  </div>
                )}

                {result.generalExplanation && (
                  <div className="pt-2 space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      General Explanation (Not claimed from a specific textbook)
                    </h3>
                    <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {result.generalExplanation}
                    </div>
                  </div>
                )}
              </div>

              {Array.isArray(result.flashcards) && result.flashcards.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">Generated Flashcards ({result.flashcards.length})</h3>
                    <button
                      type="button"
                      onClick={saveGeneratedFlashcards}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white"
                    >
                      Save to Flashcards
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {result.flashcards.map((c: any, idx: number) => (
                      <div key={idx} className="py-2.5">
                        <p className="font-medium">{c.front}</p>
                        <p className="text-slate-600 dark:text-slate-400 mt-0.5">{c.back}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(result.quizQuestions) && result.quizQuestions.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">Generated Practice Quiz ({result.quizQuestions.length})</h3>
                    <button
                      type="button"
                      onClick={saveGeneratedQuiz}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white"
                    >
                      Save to Quizzes
                    </button>
                  </div>
                  <div className="space-y-3 text-sm">
                    {result.quizQuestions.map((q: any, idx: number) => (
                      <div key={idx} className="pb-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                        <p className="font-medium">{idx + 1}. {q.question}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Answer: {q.options?.[q.correctIndex]} — {q.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
