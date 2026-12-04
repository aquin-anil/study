import React, { useEffect, useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { PublicHeader, SiteFooter, WorkspaceShell } from '../components/AppShell';
import { EmptyState, MetadataLine, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import { ALLOWED_BOARDS, ALLOWED_CLASSES } from '../utils/studoraLogic';

export function AdminDashboardPage() {
  const { user, authLoading, apiFetch, navigate, showToast } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'reports' | 'users' | 'notes' | 'catalog' | 'badges'>('reports');

  const [subjName, setSubjName] = useState('');
  const [subjBoard, setSubjBoard] = useState('Kerala State');
  const [subjClass, setSubjClass] = useState('Class 12');
  const [subjChapters, setSubjChapters] = useState('');

  const [badgeCode, setBadgeCode] = useState('');
  const [badgeName, setBadgeName] = useState('');
  const [badgeDesc, setBadgeDesc] = useState('');

  const loadAdmin = () => {
    setLoading(true);
    apiFetch<any>('/api/admin/overview')
      .then(setData)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') {
      loadAdmin();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user]);

  if (!authLoading && (!user || user.role !== 'admin')) {
    return (
      <WorkspaceShell title="Admin Console" breadcrumb="Restricted Access">
        <EmptyState
          title="Administrator permissions required"
          description="Only verified Studora moderators and administrators can access account, report, and curriculum controls."
          actionLabel="Back to Dashboard"
          onAction={() => navigate('/dashboard')}
        />
      </WorkspaceShell>
    );
  }

  const reviewReport = async (reportId: number, status: 'resolved' | 'dismissed', removeTarget = false) => {
    try {
      await apiFetch(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, removeTarget, resolutionNote: removeTarget ? 'Content removed by moderator' : status }),
      });
      showToast('Report updated.', 'success');
      loadAdmin();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const toggleSuspendUser = async (targetId: number, current: boolean) => {
    try {
      await apiFetch(`/api/admin/users/${targetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isSuspended: !current }),
      });
      showToast(current ? 'Account restored.' : 'Account suspended.', 'success');
      loadAdmin();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const toggleFeaturedNote = async (noteId: number, current: boolean) => {
    try {
      await apiFetch(`/api/admin/notes/${noteId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isFeatured: !current }),
      });
      loadAdmin();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const toggleRemovedNote = async (noteId: number, current: boolean) => {
    try {
      await apiFetch(`/api/admin/notes/${noteId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isRemoved: !current }),
      });
      loadAdmin();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/subjects', {
        method: 'POST',
        body: JSON.stringify({ name: subjName, board: subjBoard, classLevel: subjClass, chapters: subjChapters }),
      });
      setSubjName('');
      setSubjChapters('');
      loadAdmin();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const addBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/badges', {
        method: 'POST',
        body: JSON.stringify({ code: badgeCode, name: badgeName, description: badgeDesc }),
      });
      setBadgeCode('');
      setBadgeName('');
      setBadgeDesc('');
      loadAdmin();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WorkspaceShell title="Admin & Moderation Console" breadcrumb="Role-Based Administration">
      {loading || !data ? (
        <SkeletonCard />
      ) : (
        <div className="space-y-6">
          {/* Analytics */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Students</p>
              <p className="text-2xl font-bold font-display tabular-nums mt-1">{data.analytics.totalStudents}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Active Notes</p>
              <p className="text-2xl font-bold font-display tabular-nums mt-1">{data.analytics.totalNotes}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Discussions</p>
              <p className="text-2xl font-bold font-display tabular-nums mt-1">{data.analytics.totalPosts}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Study Groups</p>
              <p className="text-2xl font-bold font-display tabular-nums mt-1">{data.analytics.totalGroups}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500">Pending Reports</p>
              <p className="text-2xl font-bold font-display tabular-nums mt-1 text-rose-600">{data.analytics.pendingReports}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 w-fit">
            {(
              [
                ['reports', 'Reports Queue'],
                ['users', 'Student Accounts'],
                ['notes', 'Featured & Notes'],
                ['catalog', 'Subjects & Syllabi'],
                ['badges', 'Badges & History'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  tab === key ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'reports' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {data.reports.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">No content reports submitted.</p>
              ) : (
                data.reports.map((r: any) => (
                  <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <MetadataLine items={[r.targetType.toUpperCase(), `Target #${r.targetId}`, `Status: ${r.status}`]} />
                      <p className="font-medium text-sm mt-1">{r.reason}</p>
                      {r.details && <p className="text-xs text-slate-500 mt-0.5">{r.details}</p>}
                    </div>
                    {r.status === 'pending' && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => reviewReport(r.id, 'resolved', true)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white"
                        >
                          Remove Content
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewReport(r.id, 'dismissed', false)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {data.users.map((u: any) => (
                <div key={u.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">{u.fullName} ({u.email})</p>
                    <MetadataLine items={[u.role, u.board, u.classLevel, `${u.xp} XP`, u.isSuspended ? 'SUSPENDED' : 'Active']} />
                  </div>
                  {u.id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => toggleSuspendUser(u.id, u.isSuspended)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700"
                    >
                      {u.isSuspended ? 'Restore' : 'Suspend'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'notes' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {data.notes.map((n: any) => (
                <div key={n.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-sm">{n.title}</p>
                    <MetadataLine items={[n.subject, n.board, n.isFeatured ? 'Featured' : null, n.isRemoved ? 'Removed' : 'Published']} />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFeaturedNote(n.id, n.isFeatured)}
                      className="px-3 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700"
                    >
                      {n.isFeatured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleRemovedNote(n.id, n.isRemoved)}
                      className="px-3 py-1.5 rounded-lg text-xs border border-rose-300 text-rose-600"
                    >
                      {n.isRemoved ? 'Restore' : 'Remove'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'catalog' && (
            <div className="space-y-4">
              <form onSubmit={addSubject} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="Subject name"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <select
                  value={subjBoard}
                  onChange={(e) => setSubjBoard(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {ALLOWED_BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <select
                  value={subjClass}
                  onChange={(e) => setSubjClass(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {ALLOWED_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <button type="submit" className="rounded-lg bg-indigo-600 text-white text-sm font-medium py-2">
                  Add Category
                </button>
                <input
                  type="text"
                  value={subjChapters}
                  onChange={(e) => setSubjChapters(e.target.value)}
                  placeholder="Chapters (comma separated)"
                  className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </form>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {data.subjects.map((s: any) => (
                  <div key={s.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{s.name} · {s.board} · {s.classLevel}</p>
                      <p className="text-xs text-slate-500">{(s.chapters || []).join(', ')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/subjects/${s.id}`, { method: 'DELETE' });
                        loadAdmin();
                      }}
                      aria-label={`Delete ${s.name}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'badges' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <form onSubmit={addBadge} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <h3 className="font-semibold text-sm">Create Badge</h3>
                  <input type="text" required value={badgeCode} onChange={(e) => setBadgeCode(e.target.value)} placeholder="Code (e.g. physics_ace)" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
                  <input type="text" required value={badgeName} onChange={(e) => setBadgeName(e.target.value)} placeholder="Display Name" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
                  <input type="text" required value={badgeDesc} onChange={(e) => setBadgeDesc(e.target.value)} placeholder="Criteria description" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
                  <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white">Add Badge</button>
                </form>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                  {data.badges.map((b: any) => (
                    <div key={b.id} className="p-3.5 text-sm">
                      <p className="font-medium">{b.name} <span className="font-mono text-xs text-slate-400">({b.code})</span></p>
                      <p className="text-xs text-slate-500">{b.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>Moderation Audit History</span>
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {data.logs.map((l: any) => (
                    <div key={l.id} className="py-2.5 flex justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">{l.action}</p>
                        <p className="text-slate-500">{l.targetType} #{l.targetId} · {l.notes}</p>
                      </div>
                      <span className="text-slate-400 tabular-nums shrink-0">{new Date(l.createdAt).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}

// --- STATIC SUPPORT & LEGAL PAGES ---
export function HelpSupportPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <PublicHeader />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Help & Support</h1>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 text-sm text-slate-600 dark:text-slate-300">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">How do I upload handwritten notes?</h2>
            <p className="mt-1">Open Upload Notes from the workspace sidebar, choose your Class (6–12), Board (Kerala State SCERT, CBSE, or ICSE), and attach a clear PDF or image scan up to 10 MB.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">How do private Study Groups work?</h2>
            <p className="mt-1">When creating a group, check "Private group" to generate a unique 6-character invitation code. Share that code only with your classmates so they can join via Study Groups.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">Reporting inaccurate or inappropriate material</h2>
            <p className="mt-1">Every note, post, and profile includes a Report action. Moderators review reports promptly in the Admin Console.</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <PublicHeader />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Privacy Policy</h1>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>Studora is built for school students (Classes 6–12) with safety and privacy as defaults.</p>
          <p><strong>Profile Visibility:</strong> You may switch your profile between Public and Private in Account Settings at any time. Private profiles hide school, bio, and uploaded notes directory details from non-self viewers.</p>
          <p><strong>Messaging Controls:</strong> You can disable direct messages in Settings or block individual accounts immediately.</p>
          <p><strong>Uploaded Notes & Data:</strong> Your notes, study planner tasks, quizzes, and flashcards are stored in our PostgreSQL database. We never sell student information or show third-party ads.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <PublicHeader />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Terms & Conditions</h1>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>By using Studora, you agree to keep all shared notes, discussions, and group messages respectful and strictly educational.</p>
          <p><strong>Academic Integrity:</strong> Only upload study notes you created or have permission to share. Do not distribute copyrighted commercial answer keys or exam leaks.</p>
          <p><strong>AI Study Assistant:</strong> AI explanations distinguish source-grounded information from general guidance. Always verify critical exam formulas against your official SCERT, NCERT, or CISCE textbook.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
