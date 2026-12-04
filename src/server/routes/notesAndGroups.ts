import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  contentReports,
  noteBookmarks,
  noteComments,
  noteLikes,
  notes,
  noteViews,
  studyGroupItems,
  studyGroupMembers,
  studyGroups,
  subjectsCatalog,
  users,
} from '../../db/schema.ts';
import { ensureSampleSeeded } from '../../db/seed.ts';
import { optionalAuth, requireAuth, type AuthRequest } from '../../middleware/auth.ts';
import { awardXp, createNotification, createRateLimiter, toPublicUser } from '../helpers.ts';
import {
  filterAndSortNotes,
  generateInviteCode,
  sanitizeFilename,
  type NoteSortOption,
} from '../../utils/studoraLogic.ts';

const router = Router();
const uploadDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanBase = sanitizeFilename(path.basename(file.originalname, ext));
    cb(null, `${Date.now()}_${cleanBase}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only PDF, PNG, JPG, and WEBP files up to 10 MB are permitted.'));
    }
    cb(null, true);
  },
});

const mutationLimiter = createRateLimiter(45, 60_000);

router.get('/notes', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const classLevel = String(req.query.classLevel || 'All');
    const board = String(req.query.board || 'All');
    const subject = String(req.query.subject || 'All');
    const chapter = String(req.query.chapter || '');
    const search = String(req.query.search || '');
    const sort = (String(req.query.sort || 'recent') as NoteSortOption) || 'recent';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(req.query.limit || 24)));

    const rows = await db
      .select()
      .from(notes)
      .where(and(eq(notes.isRemoved, false), eq(notes.isPublic, true)));

    const authorIds = Array.from(new Set(rows.map((r) => r.authorId)));
    const authorRows = authorIds.length
      ? await db.select().from(users).where(inArray(users.id, authorIds))
      : [];
    const authorMap = new Map(authorRows.map((a) => [a.id, toPublicUser(a)]));

    let likedSet = new Set<number>();
    let bookmarkedSet = new Set<number>();
    if (req.dbUser) {
      const likes = await db.select().from(noteLikes).where(eq(noteLikes.userId, req.dbUser.id));
      likedSet = new Set(likes.map((l) => l.noteId));
      const bms = await db.select().from(noteBookmarks).where(eq(noteBookmarks.userId, req.dbUser.id));
      bookmarkedSet = new Set(bms.map((b) => b.noteId));
    }

    const filtered = filterAndSortNotes(rows, {
      classLevel,
      board,
      subject,
      chapter,
      search,
      sort,
    });

    const total = filtered.length;
    const paged = filtered.slice((page - 1) * limit, page * limit).map((n) => ({
      ...n,
      author: authorMap.get(n.authorId) ?? null,
      liked: likedSet.has(n.id),
      bookmarked: bookmarkedSet.has(n.id),
    }));

    const catalog = await db.select().from(subjectsCatalog).where(eq(subjectsCatalog.isActive, true));

    return res.json({
      notes: paged,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      catalog,
    });
  } catch (err) {
    console.error('List notes error:', err);
    return res.status(500).json({ error: 'Failed to load notes.' });
  }
});

router.get('/notes/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const noteId = Number(req.params.id);
    if (!Number.isInteger(noteId)) {
      return res.status(400).json({ error: 'Invalid note ID.' });
    }
    const [note] = await db
      .select()
      .from(notes)
      .where(and(eq(notes.id, noteId), eq(notes.isRemoved, false)))
      .limit(1);

    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    await db
      .update(notes)
      .set({ viewsCount: sql`${notes.viewsCount} + 1` })
      .where(eq(notes.id, note.id));

    if (req.dbUser) {
      await db.insert(noteViews).values({ noteId: note.id, userId: req.dbUser.id });
    }

    const [author] = await db.select().from(users).where(eq(users.id, note.authorId)).limit(1);
    const comments = await db
      .select()
      .from(noteComments)
      .where(eq(noteComments.noteId, note.id))
      .orderBy(desc(noteComments.createdAt));

    const commentAuthorIds = Array.from(new Set(comments.map((c) => c.authorId)));
    const commentAuthors = commentAuthorIds.length
      ? await db.select().from(users).where(inArray(users.id, commentAuthorIds))
      : [];
    const cAuthorMap = new Map(commentAuthors.map((u) => [u.id, toPublicUser(u)]));

    let liked = false;
    let bookmarked = false;
    if (req.dbUser) {
      const l = await db
        .select()
        .from(noteLikes)
        .where(and(eq(noteLikes.noteId, note.id), eq(noteLikes.userId, req.dbUser.id)))
        .limit(1);
      liked = l.length > 0;
      const b = await db
        .select()
        .from(noteBookmarks)
        .where(and(eq(noteBookmarks.noteId, note.id), eq(noteBookmarks.userId, req.dbUser.id)))
        .limit(1);
      bookmarked = b.length > 0;
    }

    return res.json({
      note: {
        ...note,
        viewsCount: note.viewsCount + 1,
        author: author ? toPublicUser(author) : null,
        liked,
        bookmarked,
      },
      comments: comments.map((c) => ({
        ...c,
        author: cAuthorMap.get(c.authorId) ?? null,
      })),
    });
  } catch (err) {
    console.error('Get note error:', err);
    return res.status(500).json({ error: 'Could not load note details.' });
  }
});

router.post('/notes', requireAuth, mutationLimiter, upload.single('file'), async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const body = req.body ?? {};
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const subject = String(body.subject || '').trim();
    const classLevel = String(body.classLevel || '').trim();
    const board = String(body.board || '').trim();
    const chapter = String(body.chapter || '').trim();
    const syllabus = String(body.syllabus || '').trim();
    const contentBody = String(body.contentBody || '').trim();
    const allowDownload = body.allowDownload === undefined ? true : body.allowDownload === true || body.allowDownload === 'true';

    if (!title || title.length < 3) {
      return res.status(400).json({ error: 'Please enter a descriptive note title.' });
    }
    if (!description || !subject || !classLevel || !board || !chapter) {
      return res.status(400).json({ error: 'Subject, class, board, chapter, and description are required.' });
    }

    let parsedTags: string[] = [];
    if (Array.isArray(body.tags)) {
      parsedTags = body.tags.map(String);
    } else if (typeof body.tags === 'string') {
      parsedTags = body.tags
        .split(',')
        .map((t: string) => t.trim())
        .filter(Boolean);
    }

    let fileUrl: string | null = null;
    let fileType = 'richtext';
    let fileName: string | null = null;

    if (req.file) {
      fileUrl = `/api/files/${req.file.filename}`;
      fileType = req.file.mimetype === 'application/pdf' ? 'pdf' : 'image';
      fileName = req.file.originalname;
    } else if (!contentBody) {
      return res.status(400).json({ error: 'Please either upload a PDF/image or write rich-text note content.' });
    }

    const [created] = await db
      .insert(notes)
      .values({
        authorId: me.id,
        title: title.slice(0, 160),
        description: description.slice(0, 800),
        contentBody,
        subject,
        classLevel,
        board,
        syllabus,
        chapter: chapter.slice(0, 140),
        tags: parsedTags.slice(0, 8),
        fileUrl,
        fileType,
        fileName,
        allowDownload,
        isPublic: true,
      })
      .returning();

    await awardXp(me.id, 30);

    return res.status(201).json({ note: { ...created, author: toPublicUser(me) } });
  } catch (err: any) {
    console.error('Upload note error:', err);
    return res.status(400).json({ error: err.message || 'Could not publish note.' });
  }
});

router.patch('/notes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const noteId = Number(req.params.id);
    const me = req.dbUser!;
    const [existing] = await db.select().from(notes).where(eq(notes.id, noteId)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Note not found.' });
    if (existing.authorId !== me.id && me.role !== 'admin') {
      return res.status(403).json({ error: 'You can only edit your own notes.' });
    }

    const body = req.body ?? {};
    const updates: Partial<typeof notes.$inferInsert> = {};
    if (typeof body.title === 'string' && body.title.trim()) updates.title = body.title.trim().slice(0, 160);
    if (typeof body.description === 'string') updates.description = body.description.trim().slice(0, 800);
    if (typeof body.contentBody === 'string') updates.contentBody = body.contentBody;
    if (typeof body.chapter === 'string') updates.chapter = body.chapter.trim();
    if (typeof body.allowDownload === 'boolean') updates.allowDownload = body.allowDownload;

    const [updated] = await db.update(notes).set(updates).where(eq(notes.id, noteId)).returning();
    return res.json({ note: updated });
  } catch (err) {
    console.error('Edit note error:', err);
    return res.status(500).json({ error: 'Could not update note.' });
  }
});

router.delete('/notes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const noteId = Number(req.params.id);
    const me = req.dbUser!;
    const [existing] = await db.select().from(notes).where(eq(notes.id, noteId)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Note not found.' });
    if (existing.authorId !== me.id && me.role !== 'admin') {
      return res.status(403).json({ error: 'You can only delete your own notes.' });
    }
    await db.delete(notes).where(eq(notes.id, noteId));
    return res.json({ deleted: true });
  } catch (err) {
    console.error('Delete note error:', err);
    return res.status(500).json({ error: 'Could not delete note.' });
  }
});

router.post('/notes/:id/like', requireAuth, async (req: AuthRequest, res) => {
  try {
    const noteId = Number(req.params.id);
    const me = req.dbUser!;
    const [note] = await db.select().from(notes).where(eq(notes.id, noteId)).limit(1);
    if (!note) return res.status(404).json({ error: 'Note not found.' });

    const existing = await db
      .select()
      .from(noteLikes)
      .where(and(eq(noteLikes.noteId, noteId), eq(noteLikes.userId, me.id)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(noteLikes).where(eq(noteLikes.id, existing[0].id));
      const [updated] = await db
        .update(notes)
        .set({ likesCount: sql`GREATEST(0, ${notes.likesCount} - 1)` })
        .where(eq(notes.id, noteId))
        .returning();
      return res.json({ liked: false, likesCount: updated.likesCount });
    }

    await db.insert(noteLikes).values({ noteId, userId: me.id });
    const [updated] = await db
      .update(notes)
      .set({ likesCount: sql`${notes.likesCount} + 1` })
      .where(eq(notes.id, noteId))
      .returning();

    const [author] = await db.select().from(users).where(eq(users.id, note.authorId)).limit(1);
    if (author && author.notifyLikes) {
      await createNotification({
        userId: note.authorId,
        actorId: me.id,
        type: 'like',
        title: 'Note Liked',
        message: `${me.fullName} liked your note "${note.title}".`,
        linkTarget: `note:${note.id}`,
      });
    }

    return res.json({ liked: true, likesCount: updated.likesCount });
  } catch (err) {
    console.error('Like note error:', err);
    return res.status(500).json({ error: 'Could not update like.' });
  }
});

router.post('/notes/:id/bookmark', requireAuth, async (req: AuthRequest, res) => {
  try {
    const noteId = Number(req.params.id);
    const me = req.dbUser!;
    const existing = await db
      .select()
      .from(noteBookmarks)
      .where(and(eq(noteBookmarks.noteId, noteId), eq(noteBookmarks.userId, me.id)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(noteBookmarks).where(eq(noteBookmarks.id, existing[0].id));
      return res.json({ bookmarked: false });
    }
    await db.insert(noteBookmarks).values({ noteId, userId: me.id });
    return res.json({ bookmarked: true });
  } catch (err) {
    console.error('Bookmark toggle error:', err);
    return res.status(500).json({ error: 'Could not update bookmark.' });
  }
});

router.get('/bookmarks', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const bms = await db
      .select()
      .from(noteBookmarks)
      .where(eq(noteBookmarks.userId, me.id))
      .orderBy(desc(noteBookmarks.createdAt));
    const ids = bms.map((b) => b.noteId);
    const items = ids.length
      ? await db
          .select()
          .from(notes)
          .where(and(inArray(notes.id, ids), eq(notes.isRemoved, false)))
      : [];
    const authorIds = Array.from(new Set(items.map((n) => n.authorId)));
    const authorRows = authorIds.length
      ? await db.select().from(users).where(inArray(users.id, authorIds))
      : [];
    const authorMap = new Map(authorRows.map((a) => [a.id, toPublicUser(a)]));

    return res.json({
      notes: items.map((n) => ({
        ...n,
        author: authorMap.get(n.authorId) ?? null,
        bookmarked: true,
      })),
    });
  } catch (err) {
    console.error('Bookmarks load error:', err);
    return res.status(500).json({ error: 'Could not load bookmarks.' });
  }
});

router.post('/notes/:id/download', optionalAuth, async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const [note] = await db.select().from(notes).where(eq(notes.id, noteId)).limit(1);
    if (!note) return res.status(404).json({ error: 'Note not found.' });
    if (!note.allowDownload) {
      return res.status(403).json({ error: 'Downloads are disabled by the author for this note.' });
    }
    const [updated] = await db
      .update(notes)
      .set({ downloadsCount: sql`${notes.downloadsCount} + 1` })
      .where(eq(notes.id, noteId))
      .returning();
    return res.json({ downloadsCount: updated.downloadsCount });
  } catch (err) {
    console.error('Download counter error:', err);
    return res.status(500).json({ error: 'Could not record download.' });
  }
});

router.post('/notes/:id/comments', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const noteId = Number(req.params.id);
    const me = req.dbUser!;
    const content = String(req.body?.content || '').trim();
    if (!content) return res.status(400).json({ error: 'Comment cannot be empty.' });

    const [note] = await db.select().from(notes).where(eq(notes.id, noteId)).limit(1);
    if (!note) return res.status(404).json({ error: 'Note not found.' });

    const [created] = await db
      .insert(noteComments)
      .values({ noteId, authorId: me.id, content: content.slice(0, 1000) })
      .returning();

    const [author] = await db.select().from(users).where(eq(users.id, note.authorId)).limit(1);
    if (author && author.notifyComments) {
      await createNotification({
        userId: note.authorId,
        actorId: me.id,
        type: 'comment',
        title: 'New Comment on Note',
        message: `${me.fullName} commented on "${note.title}".`,
        linkTarget: `note:${note.id}`,
      });
    }

    return res.status(201).json({ comment: { ...created, author: toPublicUser(me) } });
  } catch (err) {
    console.error('Add comment error:', err);
    return res.status(500).json({ error: 'Could not add comment.' });
  }
});

router.post('/reports', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { targetType, targetId, reason, details = '' } = req.body ?? {};
    if (!['note', 'post', 'user', 'message'].includes(targetType) || !Number.isInteger(Number(targetId))) {
      return res.status(400).json({ error: 'Invalid report target.' });
    }
    if (!reason || String(reason).trim().length < 3) {
      return res.status(400).json({ error: 'Please specify a reason for reporting.' });
    }
    const [created] = await db
      .insert(contentReports)
      .values({
        reporterId: me.id,
        targetType,
        targetId: Number(targetId),
        reason: String(reason).trim().slice(0, 120),
        details: String(details).trim().slice(0, 600),
      })
      .returning();
    return res.status(201).json({ report: created });
  } catch (err) {
    console.error('Submit report error:', err);
    return res.status(500).json({ error: 'Could not submit report.' });
  }
});

// Study Groups
router.get('/groups', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const allGroups = await db.select().from(studyGroups).orderBy(desc(studyGroups.createdAt));
    const memberships = req.dbUser
      ? await db.select().from(studyGroupMembers).where(eq(studyGroupMembers.userId, req.dbUser.id))
      : [];
    const joinedSet = new Set(memberships.map((m) => m.groupId));

    const allMemberCounts = await db
      .select({ groupId: studyGroupMembers.groupId, count: sql<number>`count(*)::int` })
      .from(studyGroupMembers)
      .groupBy(studyGroupMembers.groupId);
    const countMap = new Map(allMemberCounts.map((c) => [c.groupId, c.count]));

    const visible = allGroups
      .filter((g) => !g.isPrivate || joinedSet.has(g.id))
      .map((g) => ({
        ...g,
        memberCount: countMap.get(g.id) ?? 1,
        isMember: joinedSet.has(g.id),
      }));

    return res.json({ groups: visible });
  } catch (err) {
    console.error('List groups error:', err);
    return res.status(500).json({ error: 'Could not load study groups.' });
  }
});

router.post('/groups', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { name, description, subject, classLevel, board, isPrivate = false } = req.body ?? {};
    if (!name || !description || !subject || !classLevel || !board) {
      return res.status(400).json({ error: 'All study group fields are required.' });
    }
    const inviteCode = generateInviteCode(6);
    const [created] = await db
      .insert(studyGroups)
      .values({
        creatorId: me.id,
        name: String(name).trim().slice(0, 100),
        description: String(description).trim().slice(0, 500),
        subject: String(subject),
        classLevel: String(classLevel),
        board: String(board),
        isPrivate: Boolean(isPrivate),
        inviteCode,
      })
      .returning();

    await db.insert(studyGroupMembers).values({
      groupId: created.id,
      userId: me.id,
      role: 'admin',
    });

    await awardXp(me.id, 20);
    return res.status(201).json({ group: { ...created, memberCount: 1, isMember: true } });
  } catch (err) {
    console.error('Create group error:', err);
    return res.status(500).json({ error: 'Could not create study group.' });
  }
});

router.post('/groups/join', requireAuth, async (req: AuthRequest, res) => {
  try {
    const me = req.dbUser!;
    const { groupId, inviteCode } = req.body ?? {};
    let group;
    if (inviteCode) {
      const code = String(inviteCode).trim().toUpperCase();
      [group] = await db.select().from(studyGroups).where(eq(studyGroups.inviteCode, code)).limit(1);
    } else if (groupId) {
      [group] = await db.select().from(studyGroups).where(eq(studyGroups.id, Number(groupId))).limit(1);
      if (group && group.isPrivate) {
        return res.status(403).json({ error: 'Private groups require a valid invitation code.' });
      }
    }
    if (!group) {
      return res.status(404).json({ error: 'Study group not found. Check the invitation code.' });
    }

    const existing = await db
      .select()
      .from(studyGroupMembers)
      .where(and(eq(studyGroupMembers.groupId, group.id), eq(studyGroupMembers.userId, me.id)))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(studyGroupMembers).values({
        groupId: group.id,
        userId: me.id,
        role: 'member',
      });
    }

    return res.json({ group, joined: true });
  } catch (err) {
    console.error('Join group error:', err);
    return res.status(500).json({ error: 'Could not join study group.' });
  }
});

router.get('/groups/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSampleSeeded();
    const groupId = Number(req.params.id);
    const [group] = await db.select().from(studyGroups).where(eq(studyGroups.id, groupId)).limit(1);
    if (!group) return res.status(404).json({ error: 'Study group not found.' });

    const members = await db
      .select()
      .from(studyGroupMembers)
      .where(eq(studyGroupMembers.groupId, groupId));

    const isMember = req.dbUser ? members.some((m) => m.userId === req.dbUser!.id) : false;
    if (group.isPrivate && !isMember) {
      return res.status(403).json({ error: 'Join this private group with an invitation code to view its workspace.' });
    }

    const memberIds = members.map((m) => m.userId);
    const memberUsers = memberIds.length
      ? await db.select().from(users).where(inArray(users.id, memberIds))
      : [];
    const userMap = new Map(memberUsers.map((u) => [u.id, toPublicUser(u)]));

    const items = await db
      .select()
      .from(studyGroupItems)
      .where(eq(studyGroupItems.groupId, groupId))
      .orderBy(desc(studyGroupItems.createdAt));

    return res.json({
      group: { ...group, memberCount: members.length, isMember },
      members: members.map((m) => ({ ...m, user: userMap.get(m.userId) ?? null })),
      items: items.map((item) => ({ ...item, author: userMap.get(item.authorId) ?? null })),
    });
  } catch (err) {
    console.error('Group detail error:', err);
    return res.status(500).json({ error: 'Could not load study group.' });
  }
});

router.post('/groups/:id/items', requireAuth, mutationLimiter, async (req: AuthRequest, res) => {
  try {
    const groupId = Number(req.params.id);
    const me = req.dbUser!;
    const membership = await db
      .select()
      .from(studyGroupMembers)
      .where(and(eq(studyGroupMembers.groupId, groupId), eq(studyGroupMembers.userId, me.id)))
      .limit(1);
    if (membership.length === 0) {
      return res.status(403).json({ error: 'Join this study group before posting.' });
    }

    const { itemType = 'discussion', title, content, linkedNoteId, linkedQuizId, scheduledAt } = req.body ?? {};
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required.' });
    }

    const [created] = await db
      .insert(studyGroupItems)
      .values({
        groupId,
        authorId: me.id,
        itemType: String(itemType),
        title: String(title).trim().slice(0, 140),
        content: String(content).trim().slice(0, 1500),
        linkedNoteId: linkedNoteId ? Number(linkedNoteId) : null,
        linkedQuizId: linkedQuizId ? Number(linkedQuizId) : null,
        scheduledAt: scheduledAt ? String(scheduledAt) : null,
      })
      .returning();

    if (itemType === 'announcement' || itemType === 'session') {
      const members = await db
        .select()
        .from(studyGroupMembers)
        .where(eq(studyGroupMembers.groupId, groupId));
      for (const m of members) {
        if (m.userId !== me.id) {
          await createNotification({
            userId: m.userId,
            actorId: me.id,
            type: 'group_announcement',
            title: itemType === 'session' ? 'New Study Session Scheduled' : 'Group Announcement',
            message: `${me.fullName} posted "${created.title}" in your study group.`,
            linkTarget: `group:${groupId}`,
          });
        }
      }
    }

    return res.status(201).json({ item: { ...created, author: toPublicUser(me) } });
  } catch (err) {
    console.error('Create group item error:', err);
    return res.status(500).json({ error: 'Could not post to study group.' });
  }
});

export default router;
