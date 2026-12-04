import crypto from 'node:crypto';
import type { QuizQuestion } from '../db/schema.ts';

export const ALLOWED_BOARDS = ['Kerala State', 'CBSE', 'ICSE'] as const;
export const ALLOWED_CLASSES = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
] as const;

export const ALLOWED_SUBJECTS = [
  'Physics',
  'Chemistry',
  'Biology',
  'Mathematics',
  'Computer Science',
  'English',
  'Social Science',
  'Malayalam',
  'Economics',
  'Accountancy',
] as const;

export interface BadgeDefinition {
  code: string;
  name: string;
  description: string;
  xpThreshold: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    code: 'first_note',
    name: 'First Contribution',
    description: 'Shared your first study note with peers.',
    xpThreshold: 25,
  },
  {
    code: 'helpful_peer',
    name: 'Helpful Peer',
    description: 'Answered peer questions in the community feed.',
    xpThreshold: 60,
  },
  {
    code: 'knowledge_builder',
    name: 'Knowledge Builder',
    description: 'Reached 150 XP through constructive study sharing.',
    xpThreshold: 150,
  },
  {
    code: 'syllabus_mentor',
    name: 'Syllabus Mentor',
    description: 'Shared 3 or more structured chapter notes.',
    xpThreshold: 300,
  },
  {
    code: 'top_contributor',
    name: 'Top Contributor',
    description: 'Reached 500 XP helping students prepare for exams.',
    xpThreshold: 500,
  },
];

export function calculateLevelAndBadges(
  xp: number,
  currentBadges: string[],
  stats: { notesCount: number; answersCount: number; helpfulCount: number }
): {
  level: number;
  xpInCurrentLevel: number;
  xpForNextLevel: number;
  badges: string[];
  newlyEarned: string[];
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / 100) + 1;
  const xpInCurrentLevel = safeXp % 100;
  const xpForNextLevel = 100;

  const earned = new Set(currentBadges);
  const newlyEarned: string[] = [];

  const grant = (code: string) => {
    if (!earned.has(code)) {
      earned.add(code);
      newlyEarned.push(code);
    }
  };

  if (stats.notesCount >= 1) grant('first_note');
  if (stats.answersCount >= 2 || stats.helpfulCount >= 1) grant('helpful_peer');
  if (safeXp >= 150) grant('knowledge_builder');
  if (stats.notesCount >= 3 || safeXp >= 300) grant('syllabus_mentor');
  if (safeXp >= 500) grant('top_contributor');

  return {
    level,
    xpInCurrentLevel,
    xpForNextLevel,
    badges: Array.from(earned),
    newlyEarned,
  };
}

export interface FilterableNote {
  id: number;
  title: string;
  description: string;
  subject: string;
  classLevel: string;
  board: string;
  chapter: string;
  tags: string[];
  likesCount: number;
  downloadsCount: number;
  viewsCount: number;
  createdAt: string | Date;
}

export type NoteSortOption = 'recent' | 'likes' | 'downloads' | 'popular';

export function filterAndSortNotes<T extends FilterableNote>(
  items: T[],
  filters: {
    classLevel?: string;
    board?: string;
    subject?: string;
    chapter?: string;
    search?: string;
    sort?: NoteSortOption;
  }
): T[] {
  const searchLower = (filters.search ?? '').trim().toLowerCase();
  const chapterLower = (filters.chapter ?? '').trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.classLevel && filters.classLevel !== 'All' && item.classLevel !== filters.classLevel) {
      return false;
    }
    if (filters.board && filters.board !== 'All' && item.board !== filters.board) {
      return false;
    }
    if (filters.subject && filters.subject !== 'All' && item.subject !== filters.subject) {
      return false;
    }
    if (chapterLower && !item.chapter.toLowerCase().includes(chapterLower)) {
      return false;
    }
    if (searchLower) {
      const haystack = [
        item.title,
        item.description,
        item.subject,
        item.chapter,
        item.board,
        item.classLevel,
        ...(item.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchLower)) {
        return false;
      }
    }
    return true;
  });

  const sortBy = filters.sort ?? 'recent';
  return [...filtered].sort((a, b) => {
    if (sortBy === 'likes') {
      return b.likesCount - a.likesCount;
    }
    if (sortBy === 'downloads') {
      return b.downloadsCount - a.downloadsCount;
    }
    if (sortBy === 'popular') {
      const scoreA = a.viewsCount + a.likesCount * 3 + a.downloadsCount * 2;
      const scoreB = b.viewsCount + b.likesCount * 3 + b.downloadsCount * 2;
      return scoreB - scoreA;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function scoreQuizSubmission(
  questions: QuizQuestion[],
  userAnswers: number[]
): {
  score: number;
  total: number;
  percentage: number;
  xpEarned: number;
  results: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
} {
  const total = questions.length;
  let score = 0;
  const results = questions.map((q, idx) => {
    const selectedIndex = typeof userAnswers[idx] === 'number' ? userAnswers[idx] : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) score += 1;
    return {
      questionId: q.id,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const xpEarned = total > 0 ? Math.min(30, 5 + score * 4) : 0;

  return { score, total, percentage, xpEarned, results };
}

export function computeStudyPlannerMetrics(
  tasks: Array<{ completed: boolean; dueDate: string }>,
  exams: Array<{ title: string; subject: string; examDate: string }>,
  subjectProgress: Array<{ chaptersTotal: number; chaptersRevised: number }>,
  todayIso: string
): {
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  overallRevisionPercent: number;
  upcomingExams: Array<{ title: string; subject: string; examDate: string; daysRemaining: number }>;
} {
  const completedTasks = tasks.filter((t) => t.completed).length;
  const pendingTasks = tasks.filter((t) => !t.completed).length;
  const overdueTasks = tasks.filter((t) => !t.completed && t.dueDate < todayIso).length;

  let totalChapters = 0;
  let revisedChapters = 0;
  for (const sp of subjectProgress) {
    totalChapters += Math.max(0, sp.chaptersTotal);
    revisedChapters += Math.min(Math.max(0, sp.chaptersRevised), Math.max(0, sp.chaptersTotal));
  }
  const overallRevisionPercent =
    totalChapters > 0 ? Math.round((revisedChapters / totalChapters) * 100) : 0;

  const todayMs = new Date(`${todayIso}T00:00:00Z`).getTime();
  const upcomingExams = exams
    .map((ex) => {
      const exMs = new Date(`${ex.examDate}T00:00:00Z`).getTime();
      const daysRemaining = Math.ceil((exMs - todayMs) / (1000 * 60 * 60 * 24));
      return {
        title: ex.title,
        subject: ex.subject,
        examDate: ex.examDate,
        daysRemaining,
      };
    })
    .filter((ex) => !Number.isNaN(ex.daysRemaining) && ex.daysRemaining >= 0)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return {
    completedTasks,
    pendingTasks,
    overdueTasks,
    overallRevisionPercent,
    upcomingExams,
  };
}

export function validateSafeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function generateInviteCode(length = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

export function sanitizeFilename(name: string): string {
  const base = name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_{2,}/g, '_');
  return base.slice(0, 80) || 'study_material';
}
