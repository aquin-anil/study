import crypto from 'node:crypto';
import { Router } from 'express';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  communityPosts,
  directMessages,
  examCountdowns,
  follows,
  noteBookmarks,
  notes,
  noteViews,
  notifications,
  studyGoals,
  studyGroupMembers,
  studyGroups,
  subjectProgress,
  userBlocks,
  users,
} from '../../db/schema.ts';
import { ensureSampleSeeded } from '../../db/seed.ts';
import { createSessionToken, hashPassword, verifyPassword } from '../../lib/auth.ts';
import { optionalAuth, requireAuth, type AuthRequest } from '../../middleware/auth.ts';
import {
  clearSessionCookie,
  createNotification,
  createRateLimiter,
  setSessionCookie,
  toPublicUser,
} from '../helpers.ts';
import { computeStudyPlannerMetrics, validateSafeUrl } from '../../utils/studoraLogic.ts';

const router = Router();
const authLimiter = createRateLimiter(25, 60_000);

router.post('/auth/register', authLimiter, async (req, res) => {
  try {
    await ensureSampleSeeded();
    const {
      email,
      password,
      fullName,
      username,
      school = '',
      classLevel = 'Class 12',
      board = 'Kerala State',
      syllabus = 'SCERT Kerala',
      preferredLanguage = 'English',
    } = req.body ?? {};

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Please provide your full name.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const rawUsername = (username || normalizedEmail.split('@')[0])
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 24);
    if (rawUsername.length < 3) {
      return res.status(400).json({ error: 'Username must have at least 3 alphanumeric characters.' });
    }

    const existing = await db
      .select()
      .from(users)
      .where(or(eq(users.email, normalizedEmail), eq(users.username, rawUsername)))
      .limit(1);

    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email or username already exists.' });
    }

    const passwordHash = hashPassword(password);
    const uid = `local_${crypto.randomUUID()}`;
    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        passwordHash,
        username: rawUsername,
        fullName: fullName.trim(),
        school: String(school).trim(),
        classLevel: String(classLevel),
        board: String(board),
        syllabus: String(syllabus),
        preferredLanguage: String(preferredLanguage),
        subjects: ['Physics', 'Chemistry', 'Mathematics'],
        interests: ['Board Exam Prep'],
        role: normalizedEmail === 'aquinanil79@gmail.com' ? 'admin' : 'student',
      })
      .returning();

    const token = createSessionToken({
      userId: created.id,
      uid: created.uid,
      email: created.email,
    });
    setSessionCookie(req, res, token);

    return res.status(201).json({
      token,
      user: toPublicUser(created, true),
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/auth/login', authLimiter, async (req, res) => {
  try {
    await ensureSampleSeeded();
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    if (!user || !user.passwordHash || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }

    const token = createSessionToken({
      userId: user.id,
      uid: user.uid,
      email: user.email,
    });
    setSessionCookie(req, res, token);

    return res.json({
      token,
      user: toPublicUser(user, true),
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Sign in failed. Please try again.' });
  }
});

router.post('/auth/google', requireAuth, async (req: AuthRequest, res) => {
  await ensureSampleSeeded();
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Google sign-in verification failed.' });
  }
  return res.json({ user: toPublicUser(req.dbUser, true) });
});

router.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

router.get('/auth/me', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    if (!req.dbUser) {
      return res.json({ user: null, unreadNotifications: 0, unreadMessages: 0 });
    }
    const [{ count: unreadNotifs }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, req.dbUser.id), eq(notifications.isRead, false)));

    const [{ count: unreadMsgs }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(directMessages)
      .where(and(eq(directMessages.receiverId, req.dbUser.id), eq(directMessages.isRead, false)));

    return res.json({
      user: toPublicUser(req.dbUser, true),
      unreadNotifications: unreadNotifs ?? 0,
      unreadMessages: unreadMsgs ?? 0,
    });
  } catch (err) {
    console.error('auth/me error:', err);
    return res.status(500).json({ error: 'Unable to load profile.' });
  }
});

router.patch('/users/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.dbUser!;
    const body = req.body ?? {};
    if (body.avatarUrl && !validateSafeUrl(String(body.avatarUrl)) && !String(body.avatarUrl).startsWith('/')) {
      return res.status(400).json({ error: 'Invalid avatar URL.' });
    }

    const updatedFields: Partial<typeof users.$inferInsert> = {};
    if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
      updatedFields.fullName = body.fullName.trim().slice(0, 80);
    }
    if (typeof body.bio === 'string') updatedFields.bio = body.bio.slice(0, 400);
    if (typeof body.school === 'string') updatedFields.school = body.school.slice(0, 120);
    if (typeof body.classLevel === 'string') updatedFields.classLevel = body.classLevel;
    if (typeof body.board === 'string') updatedFields.board = body.board;
    if (typeof body.syllabus === 'string') updatedFields.syllabus = body.syllabus.slice(0, 80);
    if (typeof body.preferredLanguage === 'string') updatedFields.preferredLanguage = body.preferredLanguage;
    if (Array.isArray(body.subjects)) updatedFields.subjects = body.subjects.map(String).slice(0, 12);
    if (Array.isArray(body.interests)) updatedFields.interests = body.interests.map(String).slice(0, 12);
    if (typeof body.isPublic === 'boolean') updatedFields.isPublic = body.isPublic;
    if (typeof body.notifyComments === 'boolean') updatedFields.notifyComments = body.notifyComments;
    if (typeof body.notifyLikes === 'boolean') updatedFields.notifyLikes = body.notifyLikes;
    if (typeof body.notifyFollowers === 'boolean') updatedFields.notifyFollowers = body.notifyFollowers;
    if (typeof body.notifyGroups === 'boolean') updatedFields.notifyGroups = body.notifyGroups;
    if (typeof body.allowDirectMessages === 'boolean') updatedFields.allowDirectMessages = body.allowDirectMessages;
    if (typeof body.avatarUrl === 'string') updatedFields.avatarUrl = body.avatarUrl;

    const [updated] = await db
      .update(users)
      .set(updatedFields)
      .where(eq(users.id, u.id))
      .returning();

    return res.json({ user: toPublicUser(updated, true) });
  } catch (err) {
    console.error('Update user error:', err);
    return res.status(500).json({ error: 'Could not save profile changes.' });
  }
});

router.get('/users', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const search = String(req.query.search || '').trim().toLowerCase();
    const all = await db
      .select()
      .from(users)
      .where(eq(users.isSuspended, false))
      .orderBy(desc(users.xp))
      .limit(50);

    const visible = all
      .filter((u) => u.isPublic || u.id === req.dbUser?.id)
      .filter((u) => {
        if (!search) return true;
        return (
          u.fullName.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          u.school.toLowerCase().includes(search) ||
          u.board.toLowerCase().includes(search)
        );
      })
      .map((u) => toPublicUser(u, u.id === req.dbUser?.id));

    return res.json({ users: visible });
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Could not load students directory.' });
  }
});

router.get('/users/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId)) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }
    const [target] = await db.select().from(users).where(eq(users.id, targetId)).limit(1);
    if (!target) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }

    const isSelf = req.dbUser?.id === target.id;
    const [{ count: followersCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(follows)
      .where(eq(follows.followingId, target.id));
    const [{ count: followingCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(follows)
      .where(eq(follows.followerId, target.id));

    let isFollowing = false;
    let isBlocked = false;
    if (req.dbUser && !isSelf) {
      const f = await db
        .select()
        .from(follows)
        .where(and(eq(follows.followerId, req.dbUser.id), eq(follows.followingId, target.id)))
        .limit(1);
      isFollowing = f.length > 0;

      const b = await db
        .select()
        .from(userBlocks)
        .where(and(eq(userBlocks.blockerId, req.dbUser.id), eq(userBlocks.blockedId, target.id)))
        .limit(1);
      isBlocked = b.length > 0;
    }

    if (!target.isPublic && !isSelf) {
      return res.json({
        profile: {
          id: target.id,
          username: target.username,
          fullName: target.fullName,
          avatarUrl: target.avatarUrl,
          isPublic: false,
          xp: target.xp,
          level: target.level,
          badges: target.badges,
        },
        followersCount: followersCount ?? 0,
        followingCount: followingCount ?? 0,
        isFollowing,
        isBlocked,
        notes: [],
      });
    }

    const userNotes = await db
      .select()
      .from(notes)
      .where(and(eq(notes.authorId, target.id), eq(notes.isRemoved, false)))
      .orderBy(desc(notes.createdAt))
      .limit(20);

    return res.json({
      profile: toPublicUser(target, isSelf),
      followersCount: followersCount ?? 0,
      followingCount: followingCount ?? 0,
      isFollowing,
      isBlocked,
      notes: userNotes,
    });
  } catch (err) {
    console.error('Get user profile error:', err);
    return res.status(500).json({ error: 'Could not load student profile.' });
  }
});

router.post('/users/:id/follow', requireAuth, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const me = req.dbUser!;
    if (!Number.isInteger(targetId) || targetId === me.id) {
      return res.status(400).json({ error: 'Invalid follow target.' });
    }
    const existing = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, me.id), eq(follows.followingId, targetId)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(follows).where(eq(follows.id, existing[0].id));
      return res.json({ following: false });
    }

    await db.insert(follows).values({ followerId: me.id, followingId: targetId });
    const [target] = await db.select().from(users).where(eq(users.id, targetId)).limit(1);
    if (target && target.notifyFollowers) {
      await createNotification({
        userId: targetId,
        actorId: me.id,
        type: 'follow',
        title: 'New Follower',
        message: `${me.fullName} started following your study notes.`,
        linkTarget: `profile:${me.id}`,
      });
    }
    return res.json({ following: true });
  } catch (err) {
    console.error('Follow toggle error:', err);
    return res.status(500).json({ error: 'Could not update follow status.' });
  }
});

router.post('/users/:id/block', requireAuth, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const me = req.dbUser!;
    if (!Number.isInteger(targetId) || targetId === me.id) {
      return res.status(400).json({ error: 'Invalid user target.' });
    }
    const existing = await db
      .select()
      .from(userBlocks)
      .where(and(eq(userBlocks.blockerId, me.id), eq(userBlocks.blockedId, targetId)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(userBlocks).where(eq(userBlocks.id, existing[0].id));
      return res.json({ blocked: false });
    }
    await db.insert(userBlocks).values({
      blockerId: me.id,
      blockedId: targetId,
      reason: String(req.body?.reason || '').slice(0, 200),
    });
    return res.json({ blocked: true });
  } catch (err) {
    console.error('Block toggle error:', err);
    return res.status(500).json({ error: 'Could not update block status.' });
  }
});

router.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const me = req.dbUser!;

    // Recently viewed notes
    const recentViews = await db
      .select()
      .from(noteViews)
      .where(eq(noteViews.userId, me.id))
      .orderBy(desc(noteViews.viewedAt))
      .limit(6);

    const recentNoteIds = Array.from(new Set(recentViews.map((v) => v.noteId)));
    const recentlyViewedNotes = recentNoteIds.length
      ? await db
          .select()
          .from(notes)
          .where(and(inArray(notes.id, recentNoteIds), eq(notes.isRemoved, false)))
      : [];

    // Recommended notes matching user's board or classLevel
    const allPublicNotes = await db
      .select()
      .from(notes)
      .where(and(eq(notes.isRemoved, false), eq(notes.isPublic, true)))
      .orderBy(desc(notes.likesCount))
      .limit(20);

    const recommendedNotes = allPublicNotes
      .filter((n) => n.board === me.board || n.classLevel === me.classLevel || (me.subjects ?? []).includes(n.subject))
      .slice(0, 4);

    // Saved bookmarks
    const userBookmarks = await db
      .select()
      .from(noteBookmarks)
      .where(eq(noteBookmarks.userId, me.id))
      .orderBy(desc(noteBookmarks.createdAt))
      .limit(4);

    const bmIds = userBookmarks.map((b) => b.noteId);
    const bookmarkedNotes = bmIds.length
      ? await db.select().from(notes).where(inArray(notes.id, bmIds))
      : [];

    // Joined study groups
    const memberships = await db
      .select()
      .from(studyGroupMembers)
      .where(eq(studyGroupMembers.userId, me.id));
    const groupIds = memberships.map((m) => m.groupId);
    const joinedGroups = groupIds.length
      ? await db.select().from(studyGroups).where(inArray(studyGroups.id, groupIds))
      : [];

    // Recent community discussions
    const recentDiscussions = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.isRemoved, false))
      .orderBy(desc(communityPosts.createdAt))
      .limit(4);

    // Exams & Goals & Progress
    const exams = await db
      .select()
      .from(examCountdowns)
      .where(eq(examCountdowns.userId, me.id));

    const [goal] = await db
      .select()
      .from(studyGoals)
      .where(eq(studyGoals.userId, me.id))
      .limit(1);

    const progress = await db
      .select()
      .from(subjectProgress)
      .where(eq(subjectProgress.userId, me.id));

    const todayIso = new Date().toISOString().slice(0, 10);
    const plannerMetrics = computeStudyPlannerMetrics([], exams, progress, todayIso);

    const [{ count: notesSharedCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notes)
      .where(and(eq(notes.authorId, me.id), eq(notes.isRemoved, false)));

    return res.json({
      recentlyViewedNotes,
      recommendedNotes: recommendedNotes.length > 0 ? recommendedNotes : allPublicNotes.slice(0, 4),
      bookmarkedNotes,
      joinedGroups,
      recentDiscussions,
      upcomingExams: plannerMetrics.upcomingExams,
      studyGoal: goal ?? {
        dailyTargetMinutes: 90,
        completedMinutesToday: 0,
        streakDays: 1,
      },
      stats: {
        notesShared: notesSharedCount ?? 0,
        bookmarksCount: bmIds.length,
        groupsJoined: joinedGroups.length,
        overallRevisionPercent: plannerMetrics.overallRevisionPercent,
        xp: me.xp,
        level: me.level,
      },
    });
  } catch (err) {
    console.error('Dashboard load error:', err);
    return res.status(500).json({ error: 'Could not load dashboard.' });
  }
});

export default router;
