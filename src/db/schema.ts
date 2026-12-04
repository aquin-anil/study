import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  username: text('username').notNull().unique(),
  fullName: text('full_name').notNull(),
  avatarUrl: text('avatar_url'),
  bio: text('bio').notNull().default(''),
  school: text('school').notNull().default(''),
  classLevel: text('class_level').notNull().default('Class 12'),
  board: text('board').notNull().default('Kerala State'),
  syllabus: text('syllabus').notNull().default('SCERT Kerala'),
  preferredLanguage: text('preferred_language').notNull().default('English'),
  subjects: jsonb('subjects').$type<string[]>().notNull().default([]),
  interests: jsonb('interests').$type<string[]>().notNull().default([]),
  isPublic: boolean('is_public').notNull().default(true),
  role: text('role').notNull().default('student'),
  isSuspended: boolean('is_suspended').notNull().default(false),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  badges: jsonb('badges').$type<string[]>().notNull().default([]),
  notifyComments: boolean('notify_comments').notNull().default(true),
  notifyLikes: boolean('notify_likes').notNull().default(true),
  notifyFollowers: boolean('notify_followers').notNull().default(true),
  notifyGroups: boolean('notify_groups').notNull().default(true),
  allowDirectMessages: boolean('allow_direct_messages').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const follows = pgTable('follows', {
  id: serial('id').primaryKey(),
  followerId: integer('follower_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  followingId: integer('following_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userBlocks = pgTable('user_blocks', {
  id: serial('id').primaryKey(),
  blockerId: integer('blocker_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  blockedId: integer('blocked_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  reason: text('reason').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const subjectsCatalog = pgTable('subjects_catalog', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  board: text('board').notNull(),
  classLevel: text('class_level').notNull(),
  chapters: jsonb('chapters').$type<string[]>().notNull().default([]),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notes = pgTable('notes', {
  id: serial('id').primaryKey(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  contentBody: text('content_body').notNull().default(''),
  subject: text('subject').notNull(),
  classLevel: text('class_level').notNull(),
  board: text('board').notNull(),
  syllabus: text('syllabus').notNull().default(''),
  chapter: text('chapter').notNull(),
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  fileUrl: text('file_url'),
  fileType: text('file_type').notNull().default('richtext'),
  fileName: text('file_name'),
  allowDownload: boolean('allow_download').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(false),
  isPublic: boolean('is_public').notNull().default(true),
  isRemoved: boolean('is_removed').notNull().default(false),
  likesCount: integer('likes_count').notNull().default(0),
  downloadsCount: integer('downloads_count').notNull().default(0),
  viewsCount: integer('views_count').notNull().default(0),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const noteLikes = pgTable('note_likes', {
  id: serial('id').primaryKey(),
  noteId: integer('note_id')
    .references(() => notes.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const noteBookmarks = pgTable('note_bookmarks', {
  id: serial('id').primaryKey(),
  noteId: integer('note_id')
    .references(() => notes.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const noteViews = pgTable('note_views', {
  id: serial('id').primaryKey(),
  noteId: integer('note_id')
    .references(() => notes.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  viewedAt: timestamp('viewed_at').defaultNow().notNull(),
});

export const noteComments = pgTable('note_comments', {
  id: serial('id').primaryKey(),
  noteId: integer('note_id')
    .references(() => notes.id, { onDelete: 'cascade' })
    .notNull(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyGroups = pgTable('study_groups', {
  id: serial('id').primaryKey(),
  creatorId: integer('creator_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  subject: text('subject').notNull(),
  classLevel: text('class_level').notNull(),
  board: text('board').notNull(),
  isPrivate: boolean('is_private').notNull().default(false),
  inviteCode: text('invite_code').notNull().unique(),
  coverUrl: text('cover_url'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyGroupMembers = pgTable('study_group_members', {
  id: serial('id').primaryKey(),
  groupId: integer('group_id')
    .references(() => studyGroups.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull().default('member'),
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
});

export const studyGroupItems = pgTable('study_group_items', {
  id: serial('id').primaryKey(),
  groupId: integer('group_id')
    .references(() => studyGroups.id, { onDelete: 'cascade' })
    .notNull(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  itemType: text('item_type').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  linkedNoteId: integer('linked_note_id'),
  linkedQuizId: integer('linked_quiz_id'),
  scheduledAt: text('scheduled_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityPosts = pgTable('community_posts', {
  id: serial('id').primaryKey(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  postType: text('post_type').notNull().default('discussion'),
  title: text('title').notNull(),
  content: text('content').notNull(),
  subject: text('subject').notNull(),
  classLevel: text('class_level').notNull(),
  board: text('board').notNull(),
  resourceUrl: text('resource_url'),
  likesCount: integer('likes_count').notNull().default(0),
  isRemoved: boolean('is_removed').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const postLikes = pgTable('post_likes', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const postReplies = pgTable('post_replies', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  parentReplyId: integer('parent_reply_id'),
  content: text('content').notNull(),
  isHelpful: boolean('is_helpful').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const flashcardDecks = pgTable('flashcard_decks', {
  id: serial('id').primaryKey(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  groupId: integer('group_id').references(() => studyGroups.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  classLevel: text('class_level').notNull(),
  board: text('board').notNull(),
  isPublic: boolean('is_public').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const flashcards = pgTable('flashcards', {
  id: serial('id').primaryKey(),
  deckId: integer('deck_id')
    .references(() => flashcardDecks.id, { onDelete: 'cascade' })
    .notNull(),
  front: text('front').notNull(),
  back: text('back').notNull(),
  hint: text('hint').notNull().default(''),
  masteredCount: integer('mastered_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const quizzes = pgTable('quizzes', {
  id: serial('id').primaryKey(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  groupId: integer('group_id').references(() => studyGroups.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  classLevel: text('class_level').notNull(),
  board: text('board').notNull(),
  timeLimitMins: integer('time_limit_mins').notNull().default(15),
  questions: jsonb('questions').$type<QuizQuestion[]>().notNull().default([]),
  isPublic: boolean('is_public').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const quizAttempts = pgTable('quiz_attempts', {
  id: serial('id').primaryKey(),
  quizId: integer('quiz_id')
    .references(() => quizzes.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  score: integer('score').notNull(),
  total: integer('total').notNull(),
  answers: jsonb('answers').$type<number[]>().notNull().default([]),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
});

export const plannerTasks = pgTable('planner_tasks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  dueDate: text('due_date').notNull(),
  priority: text('priority').notNull().default('medium'),
  completed: boolean('completed').notNull().default(false),
  taskType: text('task_type').notNull().default('todo'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const examCountdowns = pgTable('exam_countdowns', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  examDate: text('exam_date').notNull(),
  syllabusScope: text('syllabus_scope').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyGoals = pgTable('study_goals', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  dailyTargetMinutes: integer('daily_target_minutes').notNull().default(90),
  completedMinutesToday: integer('completed_minutes_today').notNull().default(0),
  streakDays: integer('streak_days').notNull().default(1),
  lastStudyDate: text('last_study_date').notNull().default(''),
});

export const subjectProgress = pgTable('subject_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  subject: text('subject').notNull(),
  chaptersTotal: integer('chapters_total').notNull().default(10),
  chaptersRevised: integer('chapters_revised').notNull().default(0),
  confidenceScore: integer('confidence_score').notNull().default(50),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  actorId: integer('actor_id'),
  type: text('type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  linkTarget: text('link_target').notNull().default(''),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const directMessages = pgTable('direct_messages', {
  id: serial('id').primaryKey(),
  senderId: integer('sender_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  receiverId: integer('receiver_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contentReports = pgTable('content_reports', {
  id: serial('id').primaryKey(),
  reporterId: integer('reporter_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  targetType: text('target_type').notNull(),
  targetId: integer('target_id').notNull(),
  reason: text('reason').notNull(),
  details: text('details').notNull().default(''),
  status: text('status').notNull().default('pending'),
  reviewedBy: integer('reviewed_by'),
  resolutionNote: text('resolution_note').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const moderationLogs = pgTable('moderation_logs', {
  id: serial('id').primaryKey(),
  adminId: integer('admin_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: integer('target_id').notNull(),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const badgesCatalog = pgTable('badges_catalog', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  xpThreshold: integer('xp_threshold').notNull().default(0),
  criteria: text('criteria').notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  notes: many(notes),
  posts: many(communityPosts),
  flashcardDecks: many(flashcardDecks),
  quizzes: many(quizzes),
}));

export const notesRelations = relations(notes, ({ one, many }) => ({
  author: one(users, {
    fields: [notes.authorId],
    references: [users.id],
  }),
  comments: many(noteComments),
}));

export const flashcardDecksRelations = relations(flashcardDecks, ({ many }) => ({
  cards: many(flashcards),
}));

export const flashcardsRelations = relations(flashcards, ({ one }) => ({
  deck: one(flashcardDecks, {
    fields: [flashcards.deckId],
    references: [flashcardDecks.id],
  }),
}));
