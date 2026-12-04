import React, { useEffect, useState } from 'react';
import { ArrowRight, Calendar, FileUp, MessageSquarePlus } from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { EmptyState, MetadataLine, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import type { CommunityPost, StudyGroup, StudyNote } from '../types/studora';

interface DashboardData {
  recentlyViewedNotes: StudyNote[];
  recommendedNotes: StudyNote[];
  bookmarkedNotes: StudyNote[];
  joinedGroups: StudyGroup[];
  recentDiscussions: CommunityPost[];
  upcomingExams: Array<{ title: string; subject: string; examDate: string; daysRemaining: number }>;
  studyGoal: { dailyTargetMinutes: number; completedMinutesToday: number; streakDays: number };
  stats: {
    notesShared: number;
    bookmarksCount: number;
    groupsJoined: number;
    overallRevisionPercent: number;
    xp: number;
    level: number;
  };
}

export function DashboardPage() {
  const { user, authLoading, apiFetch, navigate } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      setLoading(true);
      apiFetch<DashboardData>('/api/dashboard')
        .then(setData)
        .catch(() => null)
        .finally(() => setLoading(false));
    } else if (!authLoading && !user) {
      setLoading(false);
    }
  }, [authLoading, user, apiFetch]);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Student Dashboard" breadcrumb="Studora Workspace">
        <EmptyState
          title="Sign in to view your personalized study dashboard"
          description="Track your recently viewed notes, exam countdowns, study groups, and daily goals across devices."
          actionLabel="Sign In"
          onAction={() => navigate('/login')}
        />
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell title="Student Dashboard" breadcrumb={`${user?.board || 'Curriculum'} · ${user?.classLevel || 'Student'}`}>
      {loading || !data ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Welcome & Quick Actions */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">
                Welcome back, {user?.fullName}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {user?.classLevel} · {user?.board} ({user?.syllabus}) · Level {data.stats.level} ({data.stats.xp} XP)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/upload')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap"
              >
                <FileUp className="w-4 h-4" />
                <span>Upload Notes</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/create-post')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Ask or Post</span>
              </button>
            </div>
          </div>

          {/* Learning Statistics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Notes Shared</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums">{data.stats.notesShared}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Saved Bookmarks</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums">{data.stats.bookmarksCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Study Groups</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums">{data.stats.groupsJoined}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Daily Goal Progress</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums">
                {data.studyGoal.completedMinutesToday}/{data.studyGoal.dailyTargetMinutes}m
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Recommended & Recently Viewed Notes */}
            <div className="lg:col-span-8 space-y-6">
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Recommended for your syllabus</h3>
                  <button
                    type="button"
                    onClick={() => navigate('/explore')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Explore all
                  </button>
                </div>
                {data.recommendedNotes.length === 0 ? (
                  <p className="text-sm text-slate-500">No notes found yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.recommendedNotes.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => navigate(`/notes/${n.id}`)}
                        className="w-full py-3 text-left flex items-center justify-between gap-4 hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">{n.title}</p>
                          <MetadataLine items={[n.subject, n.classLevel, n.board, `${n.likesCount} likes`]} />
                        </div>
                        <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Recently viewed notes</h3>
                  <button
                    type="button"
                    onClick={() => navigate('/bookmarks')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    View bookmarks ({data.bookmarkedNotes.length})
                  </button>
                </div>
                {data.recentlyViewedNotes.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Notes you open will appear here for quick revision.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.recentlyViewedNotes.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => navigate(`/notes/${n.id}`)}
                        className="w-full py-3 text-left flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">{n.title}</p>
                          <MetadataLine items={[n.subject, n.chapter]} />
                        </div>
                        <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Recent community discussions</h3>
                  <button
                    type="button"
                    onClick={() => navigate('/community')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Open feed
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.recentDiscussions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate('/community')}
                      className="w-full py-3 text-left"
                    >
                      <p className="font-medium text-sm text-slate-900 dark:text-slate-100">{p.title}</p>
                      <MetadataLine items={[p.subject, p.board, `${p.likesCount} likes`]} />
                    </button>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Column: Upcoming Exams & Joined Study Groups */}
            <div className="lg:col-span-4 space-y-6">
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Upcoming exams</h3>
                  <button
                    type="button"
                    onClick={() => navigate('/planner')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Planner
                  </button>
                </div>
                {data.upcomingExams.length === 0 ? (
                  <div className="text-sm text-slate-500 dark:text-slate-400 space-y-2">
                    <p>No upcoming exams scheduled yet.</p>
                    <button
                      type="button"
                      onClick={() => navigate('/planner')}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      + Add exam countdown
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.upcomingExams.slice(0, 4).map((ex, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{ex.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{ex.subject} · {ex.examDate}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
                          <Calendar className="w-3.5 h-3.5" />
                          {ex.daysRemaining}d
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Your study groups</h3>
                  <button
                    type="button"
                    onClick={() => navigate('/groups')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Browse
                  </button>
                </div>
                {data.joinedGroups.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Join a subject study group or create one with your classmates.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.joinedGroups.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => navigate(`/groups/${g.id}`)}
                        className="w-full text-left py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800 hover:text-indigo-600"
                      >
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{g.name}</p>
                        <MetadataLine items={[g.subject, g.board, g.inviteCode]} />
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
