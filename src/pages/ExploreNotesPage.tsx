import React, { useEffect, useState } from 'react';
import { Bookmark, BookOpen, Download, Heart, Search } from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { EmptyState, MetadataLine, SafeImage, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import type { StudyNote } from '../types/studora';
import { ALLOWED_BOARDS, ALLOWED_CLASSES, ALLOWED_SUBJECTS, type NoteSortOption } from '../utils/studoraLogic';

export function ExploreNotesPage() {
  const { apiFetch, navigate, user, showToast } = useApp();
  const initialSubject = (() => {
    if (typeof window === 'undefined') return 'All';
    return new URLSearchParams(window.location.search).get('subject') || 'All';
  })();

  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [classLevel, setClassLevel] = useState('All');
  const [board, setBoard] = useState('All');
  const [subject, setSubject] = useState(initialSubject);
  const [chapter, setChapter] = useState('');
  const [sort, setSort] = useState<NoteSortOption>('recent');

  const fetchNotes = async (targetPage = page) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        classLevel,
        board,
        subject,
        chapter,
        search,
        sort,
        page: String(targetPage),
        limit: '12',
      });
      const data = await apiFetch<{ notes: StudyNote[]; total: number; page: number; totalPages: number }>(
        `/api/notes?${qs.toString()}`
      );
      setNotes(data.notes || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
      setTotalPages(data.totalPages || 1);
    } catch (err: any) {
      showToast(err.message || 'Could not load notes.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes(1);
  }, [classLevel, board, subject, sort]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchNotes(1);
  };

  const toggleLike = async (e: React.MouseEvent, noteId: number) => {
    e.stopPropagation();
    if (!user) {
      showToast('Please sign in to like study notes.', 'info');
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ liked: boolean; likesCount: number }>(`/api/notes/${noteId}/like`, {
        method: 'POST',
      });
      setNotes((prev) =>
        prev.map((n) => (n.id === noteId ? { ...n, liked: res.liked, likesCount: res.likesCount } : n))
      );
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const toggleBookmark = async (e: React.MouseEvent, noteId: number) => {
    e.stopPropagation();
    if (!user) {
      showToast('Please sign in to bookmark notes.', 'info');
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ bookmarked: boolean }>(`/api/notes/${noteId}/bookmark`, {
        method: 'POST',
      });
      setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, bookmarked: res.bookmarked } : n)));
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WorkspaceShell title="Explore Notes" breadcrumb="Notes Sharing Community">
      <div className="space-y-6">
        {/* Search & Filter Panel */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search study notes"
                placeholder="Search by topic, chapter, keyword, or tag..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <input
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              aria-label="Filter by chapter"
              placeholder="Chapter filter (e.g. Ray Optics)"
              className="sm:w-56 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap"
            >
              Search Notes
            </button>
          </form>

          {/* Board Segmented Filter */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {['All', ...ALLOWED_BOARDS].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBoard(b)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    board === b
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {b === 'All' ? 'All Boards' : b}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter by class"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <option value="All">All Classes (6–12)</option>
                {ALLOWED_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                aria-label="Filter by subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <option value="All">All Subjects</option>
                {ALLOWED_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <select
                aria-label="Sort notes"
                value={sort}
                onChange={(e) => setSort(e.target.value as NoteSortOption)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <option value="recent">Recently Uploaded</option>
                <option value="likes">Most Liked</option>
                <option value="downloads">Most Downloaded</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>Showing {notes.length} of {total} notes</span>
          {(classLevel !== 'All' || board !== 'All' || subject !== 'All' || search || chapter) && (
            <button
              type="button"
              onClick={() => {
                setClassLevel('All');
                setBoard('All');
                setSubject('All');
                setChapter('');
                setSearch('');
              }}
              className="text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Notes Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : notes.length === 0 ? (
          <EmptyState
            title="No matching study notes found"
            description="Try broadening your class, board, or chapter filters, or be the first student to upload notes for this topic."
            actionLabel="Upload Notes"
            onAction={() => navigate('/upload')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {notes.map((note) => (
              <article
                key={note.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/notes/${note.id}`)}
                  className="text-left flex-1 flex flex-col"
                >
                  {note.fileUrl && note.fileType === 'image' ? (
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-200 dark:border-slate-800">
                      <SafeImage
                        src={note.fileUrl}
                        alt={note.title}
                        fallbackTitle={note.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{note.fileType === 'pdf' ? 'PDF Document' : 'Study Sheet'}</span>
                        <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <div className="flex-1 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/60 p-3.5 overflow-hidden">
                        <p className="text-xs font-mono leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-6 whitespace-pre-line">
                          {note.contentBody || note.description}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <MetadataLine
                        items={[
                          note.subject,
                          note.classLevel,
                          note.board,
                          note.isDemo ? 'Sample content' : null,
                        ]}
                      />
                      <h2 className="mt-2 font-semibold text-slate-900 dark:text-white line-clamp-2">
                        {note.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{note.chapter}</p>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                        {note.description}
                      </p>
                    </div>
                    {note.tags && note.tags.length > 0 && (
                      <p className="text-xs text-slate-400 dark:text-slate-500 truncate">
                        {note.tags.map((t) => `#${t}`).join(' ')}
                      </p>
                    )}
                  </div>
                </button>

                <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => note.author && navigate(`/profile/${note.author.id}`)}
                    className="hover:text-indigo-600 truncate font-medium"
                  >
                    {note.author?.fullName || 'Student'}
                  </button>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <button
                      type="button"
                      onClick={(e) => toggleLike(e, note.id)}
                      aria-label={`Like ${note.title}`}
                      className={`inline-flex items-center gap-1 hover:text-rose-600 ${
                        note.liked ? 'text-rose-600 font-semibold' : ''
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${note.liked ? 'fill-current' : ''}`} />
                      <span>{note.likesCount}</span>
                    </button>
                    <span className="inline-flex items-center gap-1">
                      <Download className="w-3.5 h-3.5" />
                      <span>{note.downloadsCount}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(e, note.id)}
                      aria-label={`Bookmark ${note.title}`}
                      className={`hover:text-indigo-600 ${note.bookmarked ? 'text-indigo-600' : ''}`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${note.bookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => fetchNotes(page - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-slate-500 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => fetchNotes(page + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
