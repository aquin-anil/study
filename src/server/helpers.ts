import type { NextFunction, Request, Response } from 'express';
import { count, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { notes, notifications, postReplies, users } from '../db/schema.ts';
import { calculateLevelAndBadges } from '../utils/studoraLogic.ts';
import type { DbUser } from '../middleware/auth.ts';

export function toPublicUser(u: DbUser, includePrivate = false) {
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    school: u.school,
    classLevel: u.classLevel,
    board: u.board,
    syllabus: u.syllabus,
    preferredLanguage: u.preferredLanguage,
    subjects: u.subjects,
    interests: u.interests,
    isPublic: u.isPublic,
    role: u.role,
    xp: u.xp,
    level: u.level,
    badges: u.badges,
    allowDirectMessages: u.allowDirectMessages,
    isDemo: u.isDemo,
    createdAt: u.createdAt,
    ...(includePrivate
      ? {
          email: u.email,
          notifyComments: u.notifyComments,
          notifyLikes: u.notifyLikes,
          notifyFollowers: u.notifyFollowers,
          notifyGroups: u.notifyGroups,
          isSuspended: u.isSuspended,
        }
      : {}),
  };
}

export async function createNotification(params: {
  userId: number;
  actorId?: number;
  type: string;
  title: string;
  message: string;
  linkTarget?: string;
}) {
  if (params.actorId && params.actorId === params.userId) return;
  try {
    await db.insert(notifications).values({
      userId: params.userId,
      actorId: params.actorId ?? null,
      type: params.type,
      title: params.title,
      message: params.message,
      linkTarget: params.linkTarget ?? '',
    });
  } catch (err) {
    console.error('createNotification failed:', err);
  }
}

export async function awardXp(userId: number, deltaXp: number) {
  if (deltaXp <= 0) return;
  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) return;

    const [{ value: notesCount }] = await db
      .select({ value: count() })
      .from(notes)
      .where(eq(notes.authorId, userId));
    const [{ value: answersCount }] = await db
      .select({ value: count() })
      .from(postReplies)
      .where(eq(postReplies.authorId, userId));

    const newXp = user.xp + deltaXp;
    const { level, badges, newlyEarned } = calculateLevelAndBadges(newXp, user.badges ?? [], {
      notesCount,
      answersCount,
      helpfulCount: 0,
    });

    await db
      .update(users)
      .set({ xp: newXp, level, badges })
      .where(eq(users.id, userId));

    for (const badgeCode of newlyEarned) {
      await createNotification({
        userId,
        type: 'badge',
        title: 'New Achievement Earned',
        message: `You unlocked the "${badgeCode.replace(/_/g, ' ')}" milestone for constructive study contributions.`,
        linkTarget: 'profile',
      });
    }
  } catch (err) {
    console.error('awardXp failed:', err);
  }
}

// Sliding-window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const history = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (history.length >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests in a short window. Please wait a moment and try again.',
      });
    }
    history.push(now);
    rateBuckets.set(key, history);
    next();
  };
}

export function setSessionCookie(req: Request, res: Response, token: string) {
  const isHttps = req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https';
  res.cookie('studora_session', token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

export function clearSessionCookie(req: Request, res: Response) {
  const isHttps = req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie('studora_session', {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
  });
}
