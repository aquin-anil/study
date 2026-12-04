import React, { useEffect, useState } from 'react';
import { CheckCircle2, Flag, Heart, MessageSquare, Plus, Search } from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { EmptyState, MetadataLine, ReportModal, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import type { CommunityPost } from '../types/studora';
import { ALLOWED_BOARDS, ALLOWED_CLASSES, ALLOWED_SUBJECTS } from '../utils/studoraLogic';

export function CommunityFeedPage() {
  const { apiFetch, navigate, user, showToast } = useApp();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('All');
  const [postType, setPostType] = useState('All');
  const [search, setSearch] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [reportTarget, setReportTarget] = useState<CommunityPost | null>(null);

  const loadPosts = () => {
    setLoading(true);
    const qs = new URLSearchParams({ subject, postType, search });
    apiFetch<{ posts: CommunityPost[] }>(`/api/posts?${qs.toString()}`)
      .then((d) => setPosts(d.posts || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPosts();
  }, [subject, postType]);

  const toggleLike = async (postId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ liked: boolean; likesCount: number }>(`/api/posts/${postId}/like`, {
        method: 'POST',
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, liked: res.liked, likesCount: res.likesCount } : p))
      );
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const submitReply = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    const content = (replyDrafts[postId] || '').trim();
    if (!content) return;
    try {
      const res = await apiFetch<{ reply: any }>(`/api/posts/${postId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, replies: [...(p.replies || []), res.reply] } : p))
      );
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      showToast('Reply posted! +15 XP earned.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const markHelpful = async (postId: number, replyId: number) => {
    try {
      const res = await apiFetch<{ reply: { id: number; isHelpful: boolean } }>(`/api/replies/${replyId}/helpful`, {
        method: 'POST',
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                replies: (p.replies || []).map((r) =>
                  r.id === replyId ? { ...r, isHelpful: res.reply.isHelpful } : r
                ),
              }
            : p
        )
      );
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const trending = [...posts].sort((a, b) => b.likesCount - a.likesCount).slice(0, 3);

  return (
    <WorkspaceShell title="Student Community Feed" breadcrumb="Academic Q&A & Discussions">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadPosts()}
                  placeholder="Search questions and study discussions..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => navigate('/create-post')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Create Post</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['All', 'question', 'discussion', 'resource'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPostType(t)}
                    className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                      postType === t
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t === 'All' ? 'All Posts' : `${t}s`}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter community feed by subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              >
                <option value="All">All Subjects</option>
                {ALLOWED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : posts.length === 0 ? (
            <EmptyState
              title="No discussions match this filter"
              description="Ask a conceptual doubt or share a helpful study technique with your peers."
              actionLabel="Create Post"
              onAction={() => navigate('/create-post')}
            />
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <MetadataLine
                        items={[
                          post.postType.toUpperCase(),
                          post.subject,
                          post.classLevel,
                          post.board,
                          post.isDemo ? 'Sample content' : null,
                        ]}
                      />
                      <h2 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">{post.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => (user ? setReportTarget(post) : navigate('/login'))}
                      aria-label={`Report ${post.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">{post.content}</p>

                  {post.resourceUrl && (
                    <a
                      href={post.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Open attached study resource →
                    </a>
                  )}

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <button
                      type="button"
                      onClick={() => post.author && navigate(`/profile/${post.author.id}`)}
                      className="font-medium hover:text-indigo-600"
                    >
                      {post.author?.fullName || 'Student'}
                    </button>
                    <div className="flex items-center gap-4 tabular-nums">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
                        className={`inline-flex items-center gap-1 hover:text-rose-600 ${
                          post.liked ? 'text-rose-600 font-semibold' : ''
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${post.liked ? 'fill-current' : ''}`} />
                        <span>{post.likesCount}</span>
                      </button>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{post.replies?.length || 0}</span>
                      </span>
                    </div>
                  </div>

                  {/* Replies */}
                  {post.replies && post.replies.length > 0 && (
                    <div className="pt-3 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
                      {post.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3 text-sm space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {rep.author?.fullName || 'Peer'}
                            </span>
                            <div className="flex items-center gap-2">
                              {rep.isHelpful && (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Helpful Answer
                                </span>
                              )}
                              {user && user.id === post.authorId && (
                                <button
                                  type="button"
                                  onClick={() => markHelpful(post.id, rep.id)}
                                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                                >
                                  {rep.isHelpful ? 'Unmark' : 'Mark helpful'}
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">{rep.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={(e) => submitReply(e, post.id)} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[post.id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                      aria-label={`Reply to ${post.title}`}
                      placeholder="Write a helpful answer or follow-up..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      Reply
                    </button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-3">Trending discussions</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {trending.map((t) => (
                <div key={t.id} className="py-2.5">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 line-clamp-2">{t.title}</p>
                  <MetadataLine items={[t.subject, `${t.likesCount} likes`, `${t.replies?.length || 0} replies`]} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-sm space-y-2">
            <h3 className="font-semibold text-slate-900 dark:text-white">Community Guidelines</h3>
            <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
              Keep questions specific to your syllabus, explain your current attempt when asking numericals, and be supportive when reviewing classmates' work.
            </p>
          </div>
        </aside>
      </div>

      {reportTarget && (
        <ReportModal
          targetType="post"
          targetId={reportTarget.id}
          targetLabel={reportTarget.title}
          onClose={() => setReportTarget(null)}
        />
      )}
    </WorkspaceShell>
  );
}

export function CreatePostPage() {
  const { user, authLoading, apiFetch, navigate, showToast } = useApp();
  const [postType, setPostType] = useState<'question' | 'discussion' | 'resource'>('question');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'Class 12');
  const [board, setBoard] = useState(user?.board || 'Kerala State');
  const [resourceUrl, setResourceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Create Community Post" breadcrumb="Student Community">
        <EmptyState
          title="Sign in to publish a question or study resource"
          description="Connect with peers across Kerala State, CBSE, and ICSE."
          actionLabel="Sign In"
          onAction={() => navigate('/login')}
        />
      </WorkspaceShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ postType, title, content, subject, classLevel, board, resourceUrl }),
      });
      showToast('Post published! +15 XP earned.', 'success');
      navigate('/community');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceShell title="Create Community Post" breadcrumb="Community Feed / New Post">
      <div className="max-w-2xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">Start an Educational Thread</h2>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 w-fit">
            {(['question', 'discussion', 'resource'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPostType(t)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize ${
                  postType === t ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="post-title" className="block text-sm font-medium mb-1">Title</label>
            <input
              id="post-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your question or study topic clearly"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="post-subject" className="block text-sm font-medium mb-1">Subject</label>
              <select
                id="post-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="post-class" className="block text-sm font-medium mb-1">Class</label>
              <select
                id="post-class"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="post-board" className="block text-sm font-medium mb-1">Board</label>
              <select
                id="post-board"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_BOARDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="post-content" className="block text-sm font-medium mb-1">Details</label>
            <textarea
              id="post-content"
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Explain what you've tried so far or share your study guide..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="post-url" className="block text-sm font-medium mb-1">Helpful Reference Link (Optional)</label>
            <input
              id="post-url"
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/community')}
              className="px-4 py-2 rounded-lg text-sm border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </WorkspaceShell>
  );
}
