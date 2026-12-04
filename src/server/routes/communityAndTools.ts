import { Router } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  badgesCatalog,
  communityPosts,
  contentReports,
  directMessages,
  examCountdowns,
  flashcardDecks,
  flashcards,
  moderationLogs,
  notes,
  notifications,
  plannerTasks,
  postLikes,
  postReplies,
  quizAttempts,
  quizzes,
  studyGoals,
  studyGroups,
  subjectProgress,
  subjectsCatalog,
  userBlocks,
  users,
  type QuizQuestion,
} from '../../db/schema.ts';
import { ensureSampleSeeded } from '../../db/seed.ts';
import { optionalAuth, requireAdmin, requireAuth, type AuthRequest } from '../../middleware/auth.ts';
import { awardXp, createNotification, createRateLimiter, toPublicUser } from '../helpers.ts';
import {
  computeStudyPlannerMetrics,
  scoreQuizSubmission,
  validateSafeUrl,
} from '../../utils/studoraLogic.ts';

const router = Router();
const mutationLimiter = createRateLimiter(45, 60_000);
const aiLimiter = createRateLimiter(20, 60_000);

// --- Community Feed ---
router.get('/posts', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const subject = String(req.query.subject || 'All');
    const postType = String(req.query.postType || 'All');
    const search = String(req.query.search || '').trim().toLowerCase();

    const rows = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.isRemoved, false))
      .orderBy(desc(communityPosts.createdAt));

    const filtered = rows.filter((p) => {
      if (subject !== 'All' && p.subject !== subject) return false;
      if (postType !== 'All' && p.postType !== postType) return false;
      if (search) {
        const text = `${p.title} ${p.content} ${p.subject} ${p.board}`.toLowerCase();
        if (!text.includes(search)) return false;
      }
      return true;
    });

    const authorIds = Array.from(new Set(filtered.map((p) => p.authorId)));
    const authorRows = authorIds.length
      ? await db.select().from(users).where(inArray(users.id, authorIds))
      : [];
    const authorMap = new Map(authorRows.map((a) => [a.id, toPublicUser(a)]));

    const postIds = filtered.map((p) => p.id);
    const allReplies = postIds.length
      ? await db
          .select()
          .from(postReplies)
          .where(inArray(postReplies.postId, postIds))
          .orderBy(postReplies.createdAt)
      : [];

    const replyAuthorIds = Array.from(new Set(allReplies.map((r) => r.authorId)));
    const replyAuthorRows = replyAuthorIds.length
      ? await db.select().from(users).where(inArray(users.id, replyAuthorIds))
      : [];
    const replyAuthorMap = new Map(replyAuthorRows.map((a) => [a.id, toPublicUser(a)]));

    const likedSet = new Set<number>();
    if (req.dbUser) {
      const likes = await db.select().from(postLikes).where(eq(postLikes.userId, req.dbUser.id));
      for (const l of likes) likedSet.add(l.postId);
    }

    const postsWithDetails = filtered.map((p) => ({
      ...p,
      author: authorMap.get(p.authorId) ?? null,
      liked: likedSet.has(p.id),
      replies: allReplies
        .filter((r) => r.postId === p.id)
        .map((r) => ({ ...r, author: replyAuthorMap.get(r.authorId) ?? null })),
    }));

    return res.json({ posts: postsWithDetails });
  } catch (err) {
    console.error('List posts error:', err);
    return res.status(500).json({ error: 'Could not load community feed.' });
  }
});

router.post('/posts', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const {
      postType = 'discussion',
      title,
      content,
      subject,
      classLevel,
      board,
      resourceUrl = '',
    } = req.body ?? {};

    if (!title || !content || !subject || !classLevel || !board) {
      return res.status(400).json({ error: 'Title, content, subject, class, and board are required.' });
    }
    if (resourceUrl && !validateSafeUrl(String(resourceUrl))) {
      return res.status(400).json({ error: 'Resource URL must start with http:// or https://.' });
    }

    const [created] = await db
      .insert(communityPosts)
      .values({
        authorId: me.id,
        postType: ['discussion', 'question', 'resource'].includes(postType) ? postType : 'discussion',
        title: String(title).trim().slice(0, 160),
        content: String(content).trim().slice(0, 2000),
        subject: String(subject),
        classLevel: String(classLevel),
        board: String(board),
        resourceUrl: resourceUrl ? String(resourceUrl).trim() : null,
      })
      .returning();

    await awardXp(me.id, 15);
    return res.status(201).json({
      post: { ...created, author: toPublicUser(me), liked: false, replies: [] },
    });
  } catch (err) {
    console.error('Create post error:', err);
    return res.status(500).json({ error: 'Could not publish post.' });
  }
});

router.post('/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const me = req.dbUser!;
    const existing = await db
      .select()
      .from(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, me.id)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(postLikes).where(eq(postLikes.id, existing[0].id));
      const [updated] = await db
        .update(communityPosts)
        .set({ likesCount: sql`GREATEST(0, ${communityPosts.likesCount} - 1)` })
        .where(eq(communityPosts.id, postId))
        .returning();
      return res.json({ liked: false, likesCount: updated.likesCount });
    }

    await db.insert(postLikes).values({ postId, userId: me.id });
    const [updated] = await db
      .update(communityPosts)
      .set({ likesCount: sql`${communityPosts.likesCount} + 1` })
      .where(eq(communityPosts.id, postId))
      .returning();
    return res.json({ liked: true, likesCount: updated.likesCount });
  } catch (err) {
    console.error('Post like error:', err);
    return res.status(500).json({ error: 'Could not toggle like.' });
  }
});

router.post('/posts/:id/replies', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const me = req.dbUser!;
    const content = String(req.body?.content || '').trim();
    const parentReplyId = req.body?.parentReplyId ? Number(req.body.parentReplyId) : null;
    if (!content) return res.status(400).json({ error: 'Reply cannot be empty.' });

    const [post] = await db.select().from(communityPosts).where(eq(communityPosts.id, postId)).limit(1);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const [created] = await db
      .insert(postReplies)
      .values({
        postId,
        authorId: me.id,
        parentReplyId,
        content: content.slice(0, 1200),
      })
      .returning();

    await awardXp(me.id, 15);
    await createNotification({
      userId: post.authorId,
      actorId: me.id,
      type: 'reply',
      title: 'New Discussion Reply',
      message: `${me.fullName} replied to "${post.title}".`,
      linkTarget: `community:${post.id}`,
    });

    return res.status(201).json({ reply: { ...created, author: toPublicUser(me) } });
  } catch (err) {
    console.error('Post reply error:', err);
    return res.status(500).json({ error: 'Could not post reply.' });
  }
});

router.post('/replies/:id/helpful', requireAuth, async (req: AuthRequest, res) => {
  try {
    const replyId = Number(req.params.id);
    const me = req.dbUser!;
    const [reply] = await db.select().from(postReplies).where(eq(postReplies.id, replyId)).limit(1);
    if (!reply) return res.status(404).json({ error: 'Reply not found.' });
    const [post] = await db.select().from(communityPosts).where(eq(communityPosts.id, reply.postId)).limit(1);
    if (!post || (post.authorId !== me.id && me.role !== 'admin')) {
      return res.status(403).json({ error: 'Only the post author can mark an answer helpful.' });
    }
    const [updated] = await db
      .update(postReplies)
      .set({ isHelpful: !reply.isHelpful })
      .where(eq(postReplies.id, replyId))
      .returning();
    if (updated.isHelpful) {
      await awardXp(reply.authorId, 20);
    }
    return res.json({ reply: updated });
  } catch (err) {
    console.error('Mark helpful error:', err);
    return res.status(500).json({ error: 'Could not update helpful status.' });
  }
});

// --- Flashcards ---
router.get('/flashcards', optionalAuth, async (_req, res) => {
  try {
    await ensureSampleSeeded();
    const decks = await db
      .select()
      .from(flashcardDecks)
      .orderBy(desc(flashcardDecks.createdAt));
    const deckIds = decks.map((d) => d.id);
    const cards = deckIds.length
      ? await db.select().from(flashcards).where(inArray(flashcards.deckId, deckIds))
      : [];

    return res.json({
      decks: decks.map((d) => ({
        ...d,
        cards: cards.filter((c) => c.deckId === d.id),
      })),
    });
  } catch (err) {
    console.error('Flashcards list error:', err);
    return res.status(500).json({ error: 'Could not load flashcards.' });
  }
});

router.post('/flashcards', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { title, subject, classLevel, board, groupId, cards = [] } = req.body ?? {};
    if (!title || !subject || !classLevel || !board) {
      return res.status(400).json({ error: 'Deck title, subject, class, and board are required.' });
    }
    const [deck] = await db
      .insert(flashcardDecks)
      .values({
        authorId: me.id,
        groupId: groupId ? Number(groupId) : null,
        title: String(title).trim().slice(0, 140),
        subject: String(subject),
        classLevel: String(classLevel),
        board: String(board),
        isPublic: true,
      })
      .returning();

    let insertedCards: (typeof flashcards.$inferSelect)[] = [];
    if (Array.isArray(cards) && cards.length > 0) {
      const cleanCards = cards
        .filter((c: any) => c.front && c.back)
        .slice(0, 30)
        .map((c: any) => ({
          deckId: deck.id,
          front: String(c.front).trim().slice(0, 500),
          back: String(c.back).trim().slice(0, 800),
          hint: String(c.hint || '').trim().slice(0, 200),
        }));
      if (cleanCards.length > 0) {
        insertedCards = await db.insert(flashcards).values(cleanCards).returning();
      }
    }

    await awardXp(me.id, 15);
    return res.status(201).json({ deck: { ...deck, cards: insertedCards } });
  } catch (err) {
    console.error('Create flashcard deck error:', err);
    return res.status(500).json({ error: 'Could not create flashcard deck.' });
  }
});

router.post('/flashcards/:deckId/cards', requireAuth, async (req: AuthRequest, res) => {
  try {
    const deckId = Number(req.params.deckId);
    const { front, back, hint = '' } = req.body ?? {};
    if (!front || !back) return res.status(400).json({ error: 'Front and back text are required.' });
    const [card] = await db
      .insert(flashcards)
      .values({
        deckId,
        front: String(front).trim().slice(0, 500),
        back: String(back).trim().slice(0, 800),
        hint: String(hint).trim().slice(0, 200),
      })
      .returning();
    return res.status(201).json({ card });
  } catch (err) {
    console.error('Add flashcard error:', err);
    return res.status(500).json({ error: 'Could not add flashcard.' });
  }
});

router.post('/flashcards/cards/:cardId/master', requireAuth, async (req, res) => {
  try {
    const cardId = Number(req.params.cardId);
    const [updated] = await db
      .update(flashcards)
      .set({ masteredCount: sql`${flashcards.masteredCount} + 1` })
      .where(eq(flashcards.id, cardId))
      .returning();
    return res.json({ card: updated });
  } catch (err) {
    console.error('Master flashcard error:', err);
    return res.status(500).json({ error: 'Could not update card mastery.' });
  }
});

// --- Quizzes ---
router.get('/quizzes', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const list = await db.select().from(quizzes).orderBy(desc(quizzes.createdAt));
    const attempts = req.dbUser
      ? await db
          .select()
          .from(quizAttempts)
          .where(eq(quizAttempts.userId, req.dbUser.id))
          .orderBy(desc(quizAttempts.completedAt))
      : [];
    return res.json({ quizzes: list, attempts });
  } catch (err) {
    console.error('List quizzes error:', err);
    return res.status(500).json({ error: 'Could not load quizzes.' });
  }
});

router.post('/quizzes', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { title, subject, classLevel, board, timeLimitMins = 15, groupId, questions = [] } = req.body ?? {};
    if (!title || !subject || !classLevel || !board || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Quiz title, metadata, and at least one MCQ question are required.' });
    }
    const cleanQuestions: QuizQuestion[] = questions.slice(0, 25).map((q: any, idx: number) => ({
      id: String(q.id || `q_${idx + 1}`),
      question: String(q.question || '').trim(),
      options: Array.isArray(q.options) ? q.options.map(String).slice(0, 4) : ['A', 'B', 'C', 'D'],
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex || 0))),
      explanation: String(q.explanation || '').trim(),
    }));

    const [created] = await db
      .insert(quizzes)
      .values({
        authorId: me.id,
        groupId: groupId ? Number(groupId) : null,
        title: String(title).trim().slice(0, 140),
        subject: String(subject),
        classLevel: String(classLevel),
        board: String(board),
        timeLimitMins: Math.min(120, Math.max(1, Number(timeLimitMins))),
        questions: cleanQuestions,
      })
      .returning();

    await awardXp(me.id, 20);
    return res.status(201).json({ quiz: created });
  } catch (err) {
    console.error('Create quiz error:', err);
    return res.status(500).json({ error: 'Could not save quiz.' });
  }
});

router.post('/quizzes/:id/attempt', requireAuth, async (req: AuthRequest, res) => {
  try {
    const quizId = Number(req.params.id);
    const me = req.dbUser!;
    const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, quizId)).limit(1);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' });

    const answers = Array.isArray(req.body?.answers) ? req.body.answers.map(Number) : [];
    const evaluation = scoreQuizSubmission(quiz.questions ?? [], answers);

    const [attempt] = await db
      .insert(quizAttempts)
      .values({
        quizId,
        userId: me.id,
        score: evaluation.score,
        total: evaluation.total,
        answers,
      })
      .returning();

    await awardXp(me.id, evaluation.xpEarned);
    return res.status(201).json({ attempt, evaluation });
  } catch (err) {
    console.error('Quiz attempt error:', err);
    return res.status(500).json({ error: 'Could not grade quiz submission.' });
  }
});

// --- Study Planner ---
router.get('/planner', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const tasks = await db
      .select()
      .from(plannerTasks)
      .where(eq(plannerTasks.userId, me.id))
      .orderBy(plannerTasks.dueDate);
    const exams = await db
      .select()
      .from(examCountdowns)
      .where(eq(examCountdowns.userId, me.id))
      .orderBy(examCountdowns.examDate);
    let [goal] = await db.select().from(studyGoals).where(eq(studyGoals.userId, me.id)).limit(1);
    if (!goal) {
      [goal] = await db
        .insert(studyGoals)
        .values({
          userId: me.id,
          dailyTargetMinutes: 90,
          completedMinutesToday: 0,
          streakDays: 1,
          lastStudyDate: new Date().toISOString().slice(0, 10),
        })
        .returning();
    }
    const progress = await db
      .select()
      .from(subjectProgress)
      .where(eq(subjectProgress.userId, me.id));

    const todayIso = new Date().toISOString().slice(0, 10);
    const metrics = computeStudyPlannerMetrics(tasks, exams, progress, todayIso);

    return res.json({ tasks, exams, goal, progress, metrics });
  } catch (err) {
    console.error('Planner fetch error:', err);
    return res.status(500).json({ error: 'Could not load study planner.' });
  }
});

router.post('/planner/tasks', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { title, subject, dueDate, priority = 'medium', taskType = 'todo' } = req.body ?? {};
    if (!title || !subject || !dueDate) {
      return res.status(400).json({ error: 'Task title, subject, and due date are required.' });
    }
    const [task] = await db
      .insert(plannerTasks)
      .values({
        userId: me.id,
        title: String(title).trim().slice(0, 160),
        subject: String(subject),
        dueDate: String(dueDate),
        priority: String(priority),
        taskType: String(taskType),
      })
      .returning();
    return res.status(201).json({ task });
  } catch (err) {
    console.error('Create task error:', err);
    return res.status(500).json({ error: 'Could not create task.' });
  }
});

router.patch('/planner/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const me = req.dbUser!;
    const [existing] = await db
      .select()
      .from(plannerTasks)
      .where(and(eq(plannerTasks.id, id), eq(plannerTasks.userId, me.id)))
      .limit(1);
    if (!existing) return res.status(404).json({ error: 'Task not found.' });

    const [updated] = await db
      .update(plannerTasks)
      .set({ completed: typeof req.body?.completed === 'boolean' ? req.body.completed : !existing.completed })
      .where(eq(plannerTasks.id, id))
      .returning();
    return res.json({ task: updated });
  } catch (err) {
    console.error('Toggle task error:', err);
    return res.status(500).json({ error: 'Could not update task.' });
  }
});

router.delete('/planner/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const me = req.dbUser!;
    await db.delete(plannerTasks).where(and(eq(plannerTasks.id, id), eq(plannerTasks.userId, me.id)));
    return res.json({ deleted: true });
  } catch (err) {
    console.error('Delete task error:', err);
    return res.status(500).json({ error: 'Could not delete task.' });
  }
});

router.post('/planner/exams', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { title, subject, examDate, syllabusScope = '' } = req.body ?? {};
    if (!title || !subject || !examDate) {
      return res.status(400).json({ error: 'Exam title, subject, and date are required.' });
    }
    const [exam] = await db
      .insert(examCountdowns)
      .values({
        userId: me.id,
        title: String(title).trim().slice(0, 140),
        subject: String(subject),
        examDate: String(examDate),
        syllabusScope: String(syllabusScope).slice(0, 300),
      })
      .returning();
    return res.status(201).json({ exam });
  } catch (err) {
    console.error('Create exam error:', err);
    return res.status(500).json({ error: 'Could not add exam countdown.' });
  }
});

router.delete('/planner/exams/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const me = req.dbUser!;
    await db.delete(examCountdowns).where(and(eq(examCountdowns.id, id), eq(examCountdowns.userId, me.id)));
    return res.json({ deleted: true });
  } catch (err) {
    console.error('Delete exam error:', err);
    return res.status(500).json({ error: 'Could not remove exam.' });
  }
});

router.patch('/planner/goals', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { dailyTargetMinutes, addMinutes } = req.body ?? {};
    let [goal] = await db.select().from(studyGoals).where(eq(studyGoals.userId, me.id)).limit(1);
    const today = new Date().toISOString().slice(0, 10);
    if (!goal) {
      [goal] = await db
        .insert(studyGoals)
        .values({
          userId: me.id,
          dailyTargetMinutes: Number(dailyTargetMinutes || 90),
          completedMinutesToday: Number(addMinutes || 0),
          streakDays: 1,
          lastStudyDate: today,
        })
        .returning();
      return res.json({ goal });
    }

    const newTarget = dailyTargetMinutes ? Math.min(600, Math.max(15, Number(dailyTargetMinutes))) : goal.dailyTargetMinutes;
    const isSameDay = goal.lastStudyDate === today;
    const baseMins = isSameDay ? goal.completedMinutesToday : 0;
    const newCompleted = baseMins + Math.max(0, Number(addMinutes || 0));
    const newStreak = !isSameDay && Number(addMinutes || 0) > 0 ? goal.streakDays + 1 : goal.streakDays;

    const [updated] = await db
      .update(studyGoals)
      .set({
        dailyTargetMinutes: newTarget,
        completedMinutesToday: newCompleted,
        streakDays: newStreak,
        lastStudyDate: today,
      })
      .where(eq(studyGoals.id, goal.id))
      .returning();

    return res.json({ goal: updated });
  } catch (err) {
    console.error('Update goals error:', err);
    return res.status(500).json({ error: 'Could not update study goals.' });
  }
});

router.post('/planner/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { subject, chaptersTotal, chaptersRevised, confidenceScore } = req.body ?? {};
    if (!subject) return res.status(400).json({ error: 'Subject is required.' });
    const existing = await db
      .select()
      .from(subjectProgress)
      .where(and(eq(subjectProgress.userId, me.id), eq(subjectProgress.subject, String(subject))))
      .limit(1);

    const total = Math.max(1, Number(chaptersTotal || 10));
    const revised = Math.min(total, Math.max(0, Number(chaptersRevised || 0)));
    const confidence = Math.min(100, Math.max(0, Number(confidenceScore ?? 60)));

    if (existing.length > 0) {
      const [updated] = await db
        .update(subjectProgress)
        .set({ chaptersTotal: total, chaptersRevised: revised, confidenceScore: confidence, updatedAt: new Date() })
        .where(eq(subjectProgress.id, existing[0].id))
        .returning();
      return res.json({ progress: updated });
    }

    const [created] = await db
      .insert(subjectProgress)
      .values({ userId: me.id, subject: String(subject), chaptersTotal: total, chaptersRevised: revised, confidenceScore: confidence })
      .returning();
    return res.status(201).json({ progress: created });
  } catch (err) {
    console.error('Subject progress error:', err);
    return res.status(500).json({ error: 'Could not save subject progress.' });
  }
});

// --- Notifications & Direct Messaging ---
router.get('/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const list = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, me.id))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
    return res.json({ notifications: list });
  } catch (err) {
    console.error('Notifications error:', err);
    return res.status(500).json({ error: 'Could not load notifications.' });
  }
});

router.post('/notifications/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { notificationId } = req.body ?? {};
    if (notificationId) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.id, Number(notificationId)), eq(notifications.userId, me.id)));
    } else {
      await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, me.id));
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Read notification error:', err);
    return res.status(500).json({ error: 'Could not mark notification read.' });
  }
});

router.get('/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const msgs = await db
      .select()
      .from(directMessages)
      .where(or(eq(directMessages.senderId, me.id), eq(directMessages.receiverId, me.id)))
      .orderBy(desc(directMessages.createdAt))
      .limit(100);

    const blocks = await db
      .select()
      .from(userBlocks)
      .where(or(eq(userBlocks.blockerId, me.id), eq(userBlocks.blockedId, me.id)));
    const blockedPeerIds = new Set(blocks.map((b) => (b.blockerId === me.id ? b.blockedId : b.blockerId)));

    const peerIds = Array.from(
      new Set(msgs.map((m) => (m.senderId === me.id ? m.receiverId : m.senderId)))
    ).filter((id) => !blockedPeerIds.has(id));

    const peerUsers = peerIds.length
      ? await db.select().from(users).where(inArray(users.id, peerIds))
      : [];

    const allEligible = await db
      .select()
      .from(users)
      .where(and(eq(users.isSuspended, false), eq(users.allowDirectMessages, true)))
      .limit(30);

    return res.json({
      peers: peerUsers.map((u) => toPublicUser(u)),
      directory: allEligible
        .filter((u) => u.id !== me.id && !blockedPeerIds.has(u.id))
        .map((u) => toPublicUser(u)),
      messages: msgs.filter((m) => !blockedPeerIds.has(m.senderId === me.id ? m.receiverId : m.senderId)),
    });
  } catch (err) {
    console.error('List messages error:', err);
    return res.status(500).json({ error: 'Could not load messages.' });
  }
});

router.post('/messages/:peerId', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const peerId = Number(req.params.peerId);
    const content = String(req.body?.content || '').trim();
    if (!content) return res.status(400).json({ error: 'Message cannot be empty.' });
    if (peerId === me.id) return res.status(400).json({ error: 'Cannot message yourself.' });

    const [peer] = await db.select().from(users).where(eq(users.id, peerId)).limit(1);
    if (!peer) return res.status(404).json({ error: 'Recipient not found.' });
    if (!peer.allowDirectMessages) {
      return res.status(403).json({ error: 'This student has disabled direct messages in privacy settings.' });
    }

    const blocked = await db
      .select()
      .from(userBlocks)
      .where(
        or(
          and(eq(userBlocks.blockerId, peerId), eq(userBlocks.blockedId, me.id)),
          and(eq(userBlocks.blockerId, me.id), eq(userBlocks.blockedId, peerId))
        )
      )
      .limit(1);
    if (blocked.length > 0) {
      return res.status(403).json({ error: 'Direct messaging is blocked between these accounts.' });
    }

    const [created] = await db
      .insert(directMessages)
      .values({
        senderId: me.id,
        receiverId: peerId,
        content: content.slice(0, 1200),
      })
      .returning();

    return res.status(201).json({ message: created });
  } catch (err) {
    console.error('Send message error:', err);
    return res.status(500).json({ error: 'Could not send message.' });
  }
});

// --- AI Study Assistant ---
router.post('/ai/assist', requireAuth, aiLimiter, async (req: AuthRequest, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to enable the AI Study Assistant.',
      });
    }

    const {
      mode = 'explain',
      language = 'English',
      board = 'CBSE',
      classLevel = 'Class 12',
      subject = 'Physics',
      prompt = '',
      sourceText = '',
      noteId,
    } = req.body ?? {};

    let noteContext = '';
    let noteTitle = '';
    if (noteId) {
      const [note] = await db.select().from(notes).where(eq(notes.id, Number(noteId))).limit(1);
      if (note && !note.isRemoved) {
        noteTitle = note.title;
        noteContext = `Title: ${note.title}\nSubject: ${note.subject} (${note.board} ${note.classLevel})\nChapter: ${note.chapter}\nDescription: ${note.description}\nContent:\n${note.contentBody}`;
      }
    }

    const combinedSource = [noteContext, String(sourceText || '').trim()].filter(Boolean).join('\n\n');
    if (!String(prompt).trim() && !combinedSource) {
      return res.status(400).json({ error: 'Please provide a question, concept, or study material.' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const modelName = process.env.AI_MODEL || 'gemini-4-hydrogen';

    const systemInstruction = `You are Studora's academic study assistant for Indian school students (Classes 6-12: Kerala State SCERT, CBSE, ICSE).
Preferred response language: ${language === 'Malayalam' ? 'Malayalam (clear natural Malayalam script with standard English scientific terms in parentheses where helpful)' : 'English'}.
STRICT GROUNDING POLICY:
1. You must clearly separate SOURCE-BASED points (facts strictly present in the user's provided note or study material) from GENERAL EXPLANATION (broader curriculum knowledge or intuition).
2. If NO source material was provided, or if a concept is not in the provided source text, NEVER pretend it came from the textbook or uploaded note—keep sourceBasedPoints empty or strictly scoped to what appears in the source, and place your explanation in generalExplanation.
3. For mistake explanations, guide the student with step-by-step hints rather than just giving a bare final answer.
4. Return valid JSON matching the requested schema.`;

    const userPrompt = `Task Mode: ${mode}
Curriculum Context: ${board} | ${classLevel} | ${subject}
${noteTitle ? `Attached Studora Note: "${noteTitle}"` : ''}
${combinedSource ? `--- PROVIDED STUDY SOURCE START ---\n${combinedSource.slice(0, 8000)}\n--- PROVIDED STUDY SOURCE END ---` : '--- NO UPLOADED SOURCE PROVIDED ---'}

Student Request: ${String(prompt).trim() || `Perform "${mode}" on the provided study source.`}`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sourceStatus: {
              type: Type.STRING,
              description: 'Summary indicating whether points were grounded in the provided source or general curriculum knowledge.',
            },
            sourceBasedPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Facts/points strictly derived from the provided source text. Empty if no source was provided.',
            },
            generalExplanation: {
              type: Type.STRING,
              description: 'Clear conceptual explanation, revision summary, or step-by-step mistake hint (explicitly general knowledge, not claimed to be from a textbook unless quoted in sourceBasedPoints).',
            },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  front: { type: Type.STRING },
                  back: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
              },
            },
            quizQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    return res.json({ result: parsed, model: modelName });
  } catch (err: any) {
    console.error('AI assist error:', err);
    return res.status(502).json({
      error: err?.message || 'AI Study Assistant encountered an upstream error. Please try again.',
    });
  }
});

// --- Admin Dashboard (RBAC protected) ---
router.get('/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allNotes = await db.select().from(notes).orderBy(desc(notes.createdAt));
    const allPosts = await db.select().from(communityPosts).orderBy(desc(communityPosts.createdAt));
    const allReports = await db.select().from(contentReports).orderBy(desc(contentReports.createdAt));
    const allLogs = await db.select().from(moderationLogs).orderBy(desc(moderationLogs.createdAt)).limit(40);
    const subjects = await db.select().from(subjectsCatalog).orderBy(subjectsCatalog.name);
    const badges = await db.select().from(badgesCatalog);
    const groupsCount = await db.select({ count: sql<number>`count(*)::int` }).from(studyGroups);

    return res.json({
      analytics: {
        totalStudents: allUsers.length,
        totalNotes: allNotes.filter((n) => !n.isRemoved).length,
        totalPosts: allPosts.filter((p) => !p.isRemoved).length,
        totalGroups: groupsCount[0]?.count ?? 0,
        pendingReports: allReports.filter((r) => r.status === 'pending').length,
      },
      users: allUsers.map((u) => toPublicUser(u, true)),
      notes: allNotes,
      posts: allPosts,
      reports: allReports,
      logs: allLogs,
      subjects,
      badges,
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ error: 'Could not load admin dashboard.' });
  }
});

router.patch('/admin/users/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const admin = req.dbUser!;
    const { isSuspended, role } = req.body ?? {};
    const updates: Partial<typeof users.$inferInsert> = {};
    if (typeof isSuspended === 'boolean') updates.isSuspended = isSuspended;
    if (role === 'student' || role === 'admin') updates.role = role;

    const [updated] = await db.update(users).set(updates).where(eq(users.id, targetId)).returning();
    await db.insert(moderationLogs).values({
      adminId: admin.id,
      action: typeof isSuspended === 'boolean' ? (isSuspended ? 'suspend_user' : 'unsuspend_user') : `set_role_${role}`,
      targetType: 'user',
      targetId,
      notes: `Updated by ${admin.email}`,
    });
    return res.json({ user: toPublicUser(updated, true) });
  } catch (err) {
    console.error('Admin update user error:', err);
    return res.status(500).json({ error: 'Could not update student account.' });
  }
});

router.patch('/admin/reports/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const reportId = Number(req.params.id);
    const admin = req.dbUser!;
    const { status, resolutionNote = '', removeTarget = false } = req.body ?? {};
    const [report] = await db.select().from(contentReports).where(eq(contentReports.id, reportId)).limit(1);
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    if (removeTarget) {
      if (report.targetType === 'note') {
        await db.update(notes).set({ isRemoved: true }).where(eq(notes.id, report.targetId));
      } else if (report.targetType === 'post') {
        await db.update(communityPosts).set({ isRemoved: true }).where(eq(communityPosts.id, report.targetId));
      }
    }

    const [updated] = await db
      .update(contentReports)
      .set({
        status: ['pending', 'resolved', 'dismissed'].includes(status) ? status : 'resolved',
        reviewedBy: admin.id,
        resolutionNote: String(resolutionNote).slice(0, 300),
      })
      .where(eq(contentReports.id, reportId))
      .returning();

    await db.insert(moderationLogs).values({
      adminId: admin.id,
      action: removeTarget ? 'remove_reported_content' : `report_${updated.status}`,
      targetType: report.targetType,
      targetId: report.targetId,
      notes: resolutionNote || report.reason,
    });

    return res.json({ report: updated });
  } catch (err) {
    console.error('Admin report review error:', err);
    return res.status(500).json({ error: 'Could not review report.' });
  }
});

router.patch('/admin/notes/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const noteId = Number(req.params.id);
    const admin = req.dbUser!;
    const { isFeatured, isRemoved } = req.body ?? {};
    const updates: Partial<typeof notes.$inferInsert> = {};
    if (typeof isFeatured === 'boolean') updates.isFeatured = isFeatured;
    if (typeof isRemoved === 'boolean') updates.isRemoved = isRemoved;
    const [updated] = await db.update(notes).set(updates).where(eq(notes.id, noteId)).returning();
    await db.insert(moderationLogs).values({
      adminId: admin.id,
      action: typeof isFeatured === 'boolean' ? (isFeatured ? 'feature_note' : 'unfeature_note') : (isRemoved ? 'remove_note' : 'restore_note'),
      targetType: 'note',
      targetId: noteId,
      notes: updated.title,
    });
    return res.json({ note: updated });
  } catch (err) {
    console.error('Admin note update error:', err);
    return res.status(500).json({ error: 'Could not update note.' });
  }
});

router.post('/admin/subjects', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { name, board, classLevel, chapters = [] } = req.body ?? {};
    if (!name || !board || !classLevel) {
      return res.status(400).json({ error: 'Subject name, board, and class are required.' });
    }
    const [created] = await db
      .insert(subjectsCatalog)
      .values({
        name: String(name).trim(),
        board: String(board),
        classLevel: String(classLevel),
        chapters: Array.isArray(chapters) ? chapters.map(String) : String(chapters).split(',').map((s) => s.trim()).filter(Boolean),
      })
      .returning();
    return res.status(201).json({ subject: created });
  } catch (err) {
    console.error('Admin add subject error:', err);
    return res.status(500).json({ error: 'Could not add subject category.' });
  }
});

router.delete('/admin/subjects/:id', requireAdmin, async (req, res) => {
  try {
    await db.delete(subjectsCatalog).where(eq(subjectsCatalog.id, Number(req.params.id)));
    return res.json({ deleted: true });
  } catch (err) {
    console.error('Admin delete subject error:', err);
    return res.status(500).json({ error: 'Could not delete subject.' });
  }
});

router.post('/admin/badges', requireAdmin, async (req, res) => {
  try {
    const { code, name, description, xpThreshold = 100 } = req.body ?? {};
    if (!code || !name || !description) {
      return res.status(400).json({ error: 'Badge code, name, and description are required.' });
    }
    const [created] = await db
      .insert(badgesCatalog)
      .values({
        code: String(code).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
        name: String(name).trim(),
        description: String(description).trim(),
        xpThreshold: Number(xpThreshold),
        criteria: String(description).trim(),
      })
      .returning();
    return res.status(201).json({ badge: created });
  } catch (err) {
    console.error('Admin add badge error:', err);
    return res.status(500).json({ error: 'Could not add badge.' });
  }
});

export default router;
