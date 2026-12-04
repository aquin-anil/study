import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BrainCircuit,
  Download,
  Edit3,
  Flag,
  Heart,
  Share2,
  Trash2,
} from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { MetadataLine, ReportModal, SafeImage, ShareNoteModal, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import type { NoteComment, StudyNote } from '../types/studora';

export function NoteDetailPage({ noteId }: { noteId: number }) {
  const { apiFetch, user, navigate, showToast } = useApp();
  const [note, setNote] = useState<StudyNote | null>(null);
  const [comments, setComments] = useState<NoteComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch<{ note: StudyNote; comments: NoteComment[] }>(`/api/notes/${noteId}`)
      .then((d) => {
        setNote(d.note);
        setComments(d.comments || []);
        setEditTitle(d.note.title);
        setEditDescription(d.note.description);
        setEditContent(d.note.contentBody || '');
        document.title = `${d.note.title} — Studora Notes`;
      })
      .catch((err) => {
        showToast(err.message || 'Could not load note.', 'error');
      })
      .finally(() => setLoading(false));
  }, [noteId, apiFetch, showToast]);

  const handleLike = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ liked: boolean; likesCount: number }>(`/api/notes/${noteId}/like`, {
        method: 'POST',
      });
      setNote((prev) => (prev ? { ...prev, liked: res.liked, likesCount: res.likesCount } : prev));
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ bookmarked: boolean }>(`/api/notes/${noteId}/bookmark`, {
        method: 'POST',
      });
      setNote((prev) => (prev ? { ...prev, bookmarked: res.bookmarked } : prev));
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDownload = async () => {
    if (!note) return;
    if (!note.allowDownload) {
      showToast('Downloads are disabled for this note.', 'error');
      return;
    }
    try {
      const res = await apiFetch<{ downloadsCount: number }>(`/api/notes/${note.id}/download`, {
        method: 'POST',
      });
      setNote((prev) => (prev ? { ...prev, downloadsCount: res.downloadsCount } : prev));
      if (note.fileUrl) {
        const a = document.createElement('a');
        a.href = note.fileUrl.startsWith('/api/files/') ? `${note.fileUrl}?download=1` : note.fileUrl;
        a.download = note.fileName || `${note.title.slice(0, 32)}.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        const blob = new Blob([`${note.title}\n${note.subject} · ${note.classLevel} · ${note.board}\n\n${note.contentBody}`], {
          type: 'text/plain;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${note.title.slice(0, 32).replace(/\s+/g, '_')}.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await apiFetch<{ comment: NoteComment }>(`/api/notes/${noteId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: commentText }),
      });
      setComments((prev) => [res.comment, ...prev]);
      setCommentText('');
      showToast('Comment posted.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ note: StudyNote }>(`/api/notes/${noteId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          contentBody: editContent,
        }),
      });
      setNote((prev) => (prev ? { ...prev, ...res.note } : prev));
      setEditing(false);
      showToast('Note updated.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await apiFetch(`/api/notes/${noteId}`, { method: 'DELETE' });
      showToast('Note deleted.', 'success');
      navigate('/explore');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const canModify = Boolean(user && note && (user.id === note.authorId || user.role === 'admin'));

  return (
    <WorkspaceShell title={note?.title || 'Note Viewer'} breadcrumb="Explore Notes / Note Details">
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : !note ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-slate-600 dark:text-slate-400">This study note could not be found.</p>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="mt-4 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white"
          >
            Back to Explore Notes
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Explore Notes</span>
          </button>

          <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            {editing ? (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea
                    rows={2}
                    required
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Study Notes Text</label>
                  <textarea
                    rows={6}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white">
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="space-y-2">
                  <MetadataLine
                    items={[
                      note.subject,
                      note.classLevel,
                      note.board,
                      note.chapter,
                      note.isDemo ? 'Sample content' : null,
                    ]}
                  />
                  <h2 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{note.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{note.description}</p>
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => note.author && navigate(`/profile/${note.author.id}`)}
                      className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Shared by {note.author?.fullName || 'Student'} ({note.author?.board || note.board})
                    </button>
                    <MetadataLine items={[`${note.viewsCount} views`, `${note.downloadsCount} downloads`]} />
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleLike}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      note.liked
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${note.liked ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">Like ({note.likesCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBookmark}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      note.bookmarked
                        ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${note.bookmarked ? 'fill-current' : ''}`} />
                    <span>{note.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>

                  {note.allowDownload && (
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowShare(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/ai?noteId=${note.id}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                  >
                    <BrainCircuit className="w-4 h-4" />
                    <span>Summarize with AI</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!user) navigate('/login');
                      else setShowReport(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-slate-500 hover:text-rose-600"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Report</span>
                  </button>

                  {canModify && (
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline Preview (PDF / Image / Rich-text) */}
                {note.fileUrl && note.fileType === 'image' && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <SafeImage
                      src={note.fileUrl}
                      alt={note.title}
                      fallbackTitle={note.title}
                      className="w-full max-h-[680px] object-contain mx-auto"
                    />
                  </div>
                )}

                {note.fileUrl && note.fileType === 'pdf' && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                    <iframe
                      src={note.fileUrl}
                      title={`${note.title} PDF preview`}
                      className="w-full h-[640px]"
                    />
                  </div>
                )}

                {note.contentBody && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                      Structured Notes & Formulas
                    </p>
                    <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-sans">
                      {note.contentBody}
                    </div>
                  </div>
                )}

                {note.tags && note.tags.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tags: {note.tags.map((t) => `#${t}`).join(' · ')}
                  </p>
                )}
              </>
            )}
          </article>

          {/* Comments Section */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Peer Discussion ({comments.length})
            </h3>

            <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                aria-label="Add a comment on this note"
                placeholder={user ? 'Ask a clarifying question or share feedback...' : 'Sign in to comment on this note'}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={postingComment}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap disabled:opacity-50"
              >
                {postingComment ? 'Posting...' : 'Post Comment'}
              </button>
            </form>

            {comments.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No comments yet. Start the discussion.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {comments.map((c) => (
                  <div key={c.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {c.author?.fullName || 'Student'}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{c.content}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {showShare && note && (
        <ShareNoteModal noteId={note.id} title={note.title} onClose={() => setShowShare(false)} />
      )}
      {showReport && note && (
        <ReportModal targetType="note" targetId={note.id} targetLabel={note.title} onClose={() => setShowReport(false)} />
      )}
    </WorkspaceShell>
  );
}
