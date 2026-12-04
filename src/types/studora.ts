export interface StudentUser {
  id: number;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string;
  school: string;
  classLevel: string;
  board: string;
  syllabus: string;
  preferredLanguage: string;
  subjects: string[];
  interests: string[];
  isPublic: boolean;
  role: string;
  xp: number;
  level: number;
  badges: string[];
  allowDirectMessages: boolean;
  isDemo: boolean;
  createdAt: string;
  email?: string;
  notifyComments?: boolean;
  notifyLikes?: boolean;
  notifyFollowers?: boolean;
  notifyGroups?: boolean;
  isSuspended?: boolean;
}

export interface StudyNote {
  id: number;
  authorId: number;
  title: string;
  description: string;
  contentBody: string;
  subject: string;
  classLevel: string;
  board: string;
  syllabus: string;
  chapter: string;
  tags: string[];
  fileUrl: string | null;
  fileType: 'image' | 'pdf' | 'richtext';
  fileName: string | null;
  allowDownload: boolean;
  isFeatured: boolean;
  isPublic: boolean;
  isRemoved: boolean;
  likesCount: number;
  downloadsCount: number;
  viewsCount: number;
  isDemo: boolean;
  createdAt: string;
  author?: StudentUser | null;
  liked?: boolean;
  bookmarked?: boolean;
}

export interface NoteComment {
  id: number;
  noteId: number;
  authorId: number;
  content: string;
  createdAt: string;
  author?: StudentUser | null;
}

export interface StudyGroup {
  id: number;
  creatorId: number;
  name: string;
  description: string;
  subject: string;
  classLevel: string;
  board: string;
  isPrivate: boolean;
  inviteCode: string;
  coverUrl: string | null;
  isDemo: boolean;
  createdAt: string;
  memberCount?: number;
  isMember?: boolean;
}

export interface StudyGroupItem {
  id: number;
  groupId: number;
  authorId: number;
  itemType: 'announcement' | 'discussion' | 'resource' | 'session' | 'quiz';
  title: string;
  content: string;
  linkedNoteId: number | null;
  linkedQuizId: number | null;
  scheduledAt: string | null;
  createdAt: string;
  author?: StudentUser | null;
}

export interface PostReply {
  id: number;
  postId: number;
  authorId: number;
  parentReplyId: number | null;
  content: string;
  isHelpful: boolean;
  createdAt: string;
  author?: StudentUser | null;
}

export interface CommunityPost {
  id: number;
  authorId: number;
  postType: 'discussion' | 'question' | 'resource';
  title: string;
  content: string;
  subject: string;
  classLevel: string;
  board: string;
  resourceUrl: string | null;
  likesCount: number;
  isDemo: boolean;
  createdAt: string;
  author?: StudentUser | null;
  liked?: boolean;
  replies?: PostReply[];
}

export interface Flashcard {
  id: number;
  deckId: number;
  front: string;
  back: string;
  hint: string;
  masteredCount: number;
}

export interface FlashcardDeck {
  id: number;
  authorId: number;
  groupId: number | null;
  title: string;
  subject: string;
  classLevel: string;
  board: string;
  isPublic: boolean;
  isDemo: boolean;
  cards: Flashcard[];
}

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizItem {
  id: number;
  authorId: number;
  groupId: number | null;
  title: string;
  subject: string;
  classLevel: string;
  board: string;
  timeLimitMins: number;
  questions: QuizQuestionItem[];
  isDemo: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  linkTarget: string;
  isRead: boolean;
  createdAt: string;
}

export interface DirectMessageItem {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  isRead: boolean;
  createdAt: string;
}
