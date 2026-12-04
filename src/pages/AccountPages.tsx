import React, { useEffect, useState } from 'react';
import { Award, Bell, Bookmark, Check, Flag, Lock, MessageSquare, Send, ShieldBan, UserPlus } from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { EmptyState, MetadataLine, ReportModal, SafeImage, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import type { DirectMessageItem, NotificationItem, StudentUser, StudyNote } from '../types/studora';
import { ALLOWED_BOARDS, ALLOWED_CLASSES, ALLOWED_SUBJECTS, BADGE_DEFINITIONS } from '../utils/studoraLogic';

// --- PROFILE & LEADERBOARD PAGE ---
export function ProfilePage({ profileId }: { profileId?: number }) {
  const { user, authLoading, apiFetch, navigate, showToast } = useApp();
  const targetId = profileId || user?.id;

  const [profile, setProfile] = useState<StudentUser | null>(null);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [leaderboard, setLeaderboard] = useState<StudentUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    apiFetch<{ users: StudentUser[] }>('/api/users')
      .then((d) => setLeaderboard((d.users || []).slice(0, 6)))
      .catch(() => null);
  }, [apiFetch]);

  useEffect(() => {
    if (!targetId) {
      if (!authLoading) setLoading(false);
      return;
    }
    setLoading(true);
    apiFetch<{
      profile: StudentUser;
      notes: StudyNote[];
      followersCount: number;
      followingCount: number;
      isFollowing: boolean;
      isBlocked: boolean;
    }>(`/api/users/${targetId}`)
      .then((d) => {
        setProfile(d.profile);
        setNotes(d.notes || []);
        setFollowersCount(d.followersCount);
        setFollowingCount(d.followingCount);
        setIsFollowing(d.isFollowing);
        setIsBlocked(d.isBlocked);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [targetId, authLoading, apiFetch, showToast]);

  if (!authLoading && !targetId) {
    return (
      <WorkspaceShell title="Student Profile" breadcrumb="Studora Profile">
        <EmptyState
          title="Sign in to view your student profile"
          description="Customize your school, class, syllabus board, academic interests, and earn contribution badges."
          actionLabel="Sign In"
          onAction={() => navigate('/login')}
        />
      </WorkspaceShell>
    );
  }

  const toggleFollow = async () => {
    if (!user || !profile) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ following: boolean }>(`/api/users/${profile.id}/follow`, { method: 'POST' });
      setIsFollowing(res.following);
      setFollowersCount((c) => (res.following ? c + 1 : Math.max(0, c - 1)));
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const toggleBlock = async () => {
    if (!user || !profile) return;
    try {
      const res = await apiFetch<{ blocked: boolean }>(`/api/users/${profile.id}/block`, { method: 'POST' });
      setIsBlocked(res.blocked);
      showToast(res.blocked ? 'Student blocked.' : 'Student unblocked.', 'info');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const isSelf = Boolean(user && profile && user.id === profile.id);

  return (
    <WorkspaceShell title={profile?.fullName || 'Student Profile'} breadcrumb="Community / Student Profile">
      {loading ? (
        <SkeletonCard />
      ) : !profile ? (
        <EmptyState title="Profile not found" description="This student profile could not be loaded." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                    <SafeImage
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      fallbackTitle={profile.fullName.slice(0, 2).toUpperCase()}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">
                      {profile.fullName}
                    </h2>
                    <MetadataLine
                      items={[
                        `@${profile.username}`,
                        profile.classLevel,
                        profile.board,
                        !profile.isPublic ? 'Private Profile' : null,
                      ]}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isSelf ? (
                    <button
                      type="button"
                      onClick={() => navigate('/settings')}
                      className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Edit Profile
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={toggleFollow}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium ${
                          isFollowing
                            ? 'border border-slate-300 dark:border-slate-700'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{isFollowing ? 'Following' : 'Follow'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/messages?peer=${profile.id}`)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        aria-label="Message student"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleBlock}
                        aria-label={isBlocked ? 'Unblock student' : 'Block student'}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                      >
                        <ShieldBan className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowReport(true)}
                        aria-label="Report profile"
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {!profile.isPublic && !isSelf ? (
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>This student has set their profile details to private.</span>
                </div>
              ) : (
                <>
                  {profile.bio && <p className="text-sm text-slate-700 dark:text-slate-300">{profile.bio}</p>}
                  <MetadataLine
                    items={[
                      profile.school || 'School not listed',
                      `Syllabus: ${profile.syllabus}`,
                      `Language: ${profile.preferredLanguage}`,
                      `${followersCount} followers`,
                      `${followingCount} following`,
                    ]}
                  />
                  {profile.subjects && profile.subjects.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Subjects: {profile.subjects.join(' · ')}
                    </p>
                  )}
                </>
              )}
            </section>

            {/* Rewards & Badges */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-600" />
                  <span>Contributor Recognition</span>
                </h3>
                <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                  Level {profile.level} · {profile.xp} XP
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BADGE_DEFINITIONS.map((b) => {
                  const unlocked = (profile.badges || []).includes(b.code);
                  return (
                    <div
                      key={b.code}
                      className={`rounded-lg border p-3.5 ${
                        unlocked
                          ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800 opacity-55'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {b.name} {unlocked ? '· Unlocked' : ''}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{b.description}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Shared Notes */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">Shared Study Notes ({notes.length})</h3>
              {notes.length === 0 ? (
                <p className="text-sm text-slate-500">No shared notes visible yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {notes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => navigate(`/notes/${n.id}`)}
                      className="w-full py-3 text-left flex items-center justify-between gap-4 hover:text-indigo-600"
                    >
                      <div>
                        <p className="text-sm font-medium">{n.title}</p>
                        <MetadataLine items={[n.subject, n.classLevel, `${n.likesCount} likes`]} />
                      </div>
                      <span className="text-xs text-indigo-600 dark:text-indigo-400">View</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                Top Helpful Contributors
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ranked solely by constructive notes shared and helpful peer answers.
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {leaderboard.map((u, idx) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => navigate(`/profile/${u.id}`)}
                    className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:text-indigo-600"
                  >
                    <span className="text-sm truncate">
                      <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">0{idx + 1}.</span>
                      {u.fullName}
                    </span>
                    <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">{u.xp} XP</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {showReport && profile && (
        <ReportModal
          targetType="user"
          targetId={profile.id}
          targetLabel={profile.fullName}
          onClose={() => setShowReport(false)}
        />
      )}
    </WorkspaceShell>
  );
}

// --- BOOKMARKS PAGE ---
export function BookmarksPage() {
  const { apiFetch, user, authLoading, navigate, showToast } = useApp();
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      setLoading(true);
      apiFetch<{ notes: StudyNote[] }>('/api/bookmarks')
        .then((d) => setNotes(d.notes || []))
        .catch((err) => showToast(err.message, 'error'))
        .finally(() => setLoading(false));
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, apiFetch, showToast]);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Bookmarks" breadcrumb="Saved Study Materials">
        <EmptyState
          title="Sign in to view your saved bookmarks"
          description="Bookmark important chapter notes so you can revise them quickly before exams."
          actionLabel="Sign In"
          onAction={() => navigate('/login')}
        />
      </WorkspaceShell>
    );
  }

  const removeBookmark = async (noteId: number) => {
    try {
      await apiFetch(`/api/notes/${noteId}/bookmark`, { method: 'POST' });
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      showToast('Bookmark removed.', 'info');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WorkspaceShell title="Saved Bookmarks" breadcrumb="Study Library / Bookmarks">
      {loading ? (
        <SkeletonCard />
      ) : notes.length === 0 ? (
        <EmptyState
          title="No bookmarked notes yet"
          description="Explore notes across Kerala State, CBSE, and ICSE and save your favorites here."
          actionLabel="Explore Notes"
          onAction={() => navigate('/explore')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notes.map((n) => (
            <div
              key={n.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <MetadataLine items={[n.subject, n.classLevel, n.board]} />
                <h2 className="mt-2 font-semibold text-slate-900 dark:text-white">{n.title}</h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{n.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => navigate(`/notes/${n.id}`)}
                  className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Open Note
                </button>
                <button
                  type="button"
                  onClick={() => removeBookmark(n.id)}
                  aria-label={`Remove bookmark ${n.title}`}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600"
                >
                  <Bookmark className="w-3.5 h-3.5 fill-current" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </WorkspaceShell>
  );
}

// --- NOTIFICATIONS PAGE ---
export function NotificationsPage() {
  const { apiFetch, user, authLoading, navigate, refreshUser, showToast } = useApp();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifs = () => {
    setLoading(true);
    apiFetch<{ notifications: NotificationItem[] }>('/api/notifications')
      .then((d) => setItems(d.notifications || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && user) loadNotifs();
    else if (!authLoading) setLoading(false);
  }, [authLoading, user]);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Notifications" breadcrumb="Activity">
        <EmptyState title="Sign in to view notifications" description="See comments, likes, followers, and group updates." actionLabel="Sign In" onAction={() => navigate('/login')} />
      </WorkspaceShell>
    );
  }

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read', { method: 'POST', body: JSON.stringify({}) });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await refreshUser();
  };

  const openNotification = async (n: NotificationItem) => {
    if (!n.isRead) {
      await apiFetch('/api/notifications/read', { method: 'POST', body: JSON.stringify({ notificationId: n.id }) });
      setItems((prev) => prev.map((it) => (it.id === n.id ? { ...it, isRead: true } : it)));
      await refreshUser();
    }
    if (n.linkTarget.startsWith('note:')) navigate(`/notes/${n.linkTarget.split(':')[1]}`);
    else if (n.linkTarget.startsWith('group:')) navigate(`/groups/${n.linkTarget.split(':')[1]}`);
    else if (n.linkTarget.startsWith('profile:')) navigate(`/profile/${n.linkTarget.split(':')[1]}`);
    else if (n.linkTarget.startsWith('community:')) navigate('/community');
  };

  return (
    <WorkspaceShell title="Notifications" breadcrumb="Activity Updates">
      <div className="max-w-3xl space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Comments, likes, followers, study group invitations, and milestones.
          </p>
          {items.some((i) => !i.isRead) && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        {loading ? (
          <SkeletonCard />
        ) : items.length === 0 ? (
          <EmptyState
            title="All caught up"
            description="When classmates comment on your notes, follow you, or announce study sessions, updates appear here."
          />
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {items.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => openNotification(n)}
                className={`w-full p-4 text-left flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                  !n.isRead ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{n.message}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}

// --- DIRECT MESSAGES PAGE ---
export function MessagesPage() {
  const { apiFetch, user, authLoading, navigate, showToast } = useApp();
  const initialPeer = (() => {
    if (typeof window === 'undefined') return null;
    const p = new URLSearchParams(window.location.search).get('peer');
    return p ? Number(p) : null;
  })();

  const [directory, setDirectory] = useState<StudentUser[]>([]);
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [activePeerId, setActivePeerId] = useState<number | null>(initialPeer);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMessages = () => {
    setLoading(true);
    apiFetch<{ directory: StudentUser[]; peers: StudentUser[]; messages: DirectMessageItem[] }>('/api/messages')
      .then((d) => {
        const merged = [...(d.peers || [])];
        for (const u of d.directory || []) {
          if (!merged.some((m) => m.id === u.id)) merged.push(u);
        }
        setDirectory(merged);
        setMessages(d.messages || []);
        if (!activePeerId && merged.length > 0) setActivePeerId(merged[0].id);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && user) loadMessages();
    else if (!authLoading) setLoading(false);
  }, [authLoading, user]);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Direct Messages" breadcrumb="Collaborate">
        <EmptyState title="Sign in to message classmates" description="Direct messaging includes privacy and block controls." actionLabel="Sign In" onAction={() => navigate('/login')} />
      </WorkspaceShell>
    );
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeerId || !draft.trim()) return;
    try {
      const res = await apiFetch<{ message: DirectMessageItem }>(`/api/messages/${activePeerId}`, {
        method: 'POST',
        body: JSON.stringify({ content: draft }),
      });
      setMessages((prev) => [res.message, ...prev]);
      setDraft('');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const thread = messages
    .filter(
      (m) =>
        (m.senderId === user?.id && m.receiverId === activePeerId) ||
        (m.senderId === activePeerId && m.receiverId === user?.id)
    )
    .reverse();

  const activePeer = directory.find((p) => p.id === activePeerId);

  return (
    <WorkspaceShell title="Direct Messages" breadcrumb="Privacy-Controlled Peer Chat">
      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[480px]">
          <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <p className="text-sm font-semibold">Classmates</p>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[440px] overflow-y-auto">
              {directory.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">No classmates available for messaging.</p>
              ) : (
                directory.map((peer) => (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => setActivePeerId(peer.id)}
                    className={`w-full p-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                      activePeerId === peer.id ? 'bg-indigo-50 dark:bg-indigo-950/40' : ''
                    }`}
                  >
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{peer.fullName}</p>
                    <MetadataLine items={[peer.classLevel, peer.board]} />
                  </button>
                ))
              )}
            </div>
          </aside>

          <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">{activePeer?.fullName || 'Select a student'}</p>
                {activePeer && <MetadataLine items={[activePeer.board, activePeer.classLevel]} />}
              </div>
              {activePeer && (
                <button
                  type="button"
                  onClick={() => navigate(`/profile/${activePeer.id}`)}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  View Profile
                </button>
              )}
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px]">
              {thread.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-12">
                  Start a study conversation with {activePeer?.fullName || 'a peer'}.
                </p>
              ) : (
                thread.map((m) => {
                  const mine = m.senderId === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] rounded-xl px-3.5 py-2 text-sm ${
                          mine
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <p>{m.content}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={sendMessage} className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a respectful message..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={!activePeerId}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}

// --- SETTINGS PAGE ---
export function SettingsPage() {
  const { user, authLoading, apiFetch, refreshUser, navigate, showToast, theme, toggleTheme } = useApp();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [school, setSchool] = useState(user?.school || '');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'Class 12');
  const [board, setBoard] = useState(user?.board || 'Kerala State');
  const [syllabus, setSyllabus] = useState(user?.syllabus || 'SCERT Kerala');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'English');
  const [subjects, setSubjects] = useState<string[]>(user?.subjects || []);
  const [isPublic, setIsPublic] = useState(user?.isPublic ?? true);
  const [allowDirectMessages, setAllowDirectMessages] = useState(user?.allowDirectMessages ?? true);
  const [notifyComments, setNotifyComments] = useState(user?.notifyComments ?? true);
  const [notifyLikes, setNotifyLikes] = useState(user?.notifyLikes ?? true);
  const [notifyFollowers, setNotifyFollowers] = useState(user?.notifyFollowers ?? true);
  const [notifyGroups, setNotifyGroups] = useState(user?.notifyGroups ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setBio(user.bio);
      setSchool(user.school);
      setClassLevel(user.classLevel);
      setBoard(user.board);
      setSyllabus(user.syllabus);
      setPreferredLanguage(user.preferredLanguage);
      setSubjects(user.subjects || []);
      setIsPublic(user.isPublic);
      setAllowDirectMessages(user.allowDirectMessages);
      setNotifyComments(user.notifyComments ?? true);
      setNotifyLikes(user.notifyLikes ?? true);
      setNotifyFollowers(user.notifyFollowers ?? true);
      setNotifyGroups(user.notifyGroups ?? true);
    }
  }, [user]);

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Settings" breadcrumb="Account">
        <EmptyState title="Sign in to manage account settings" description="Customize your syllabus, profile visibility, and notifications." actionLabel="Sign In" onAction={() => navigate('/login')} />
      </WorkspaceShell>
    );
  }

  const toggleSubject = (s: string) => {
    setSubjects((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          bio,
          school,
          classLevel,
          board,
          syllabus,
          preferredLanguage,
          subjects,
          isPublic,
          allowDirectMessages,
          notifyComments,
          notifyLikes,
          notifyFollowers,
          notifyGroups,
        }),
      });
      await refreshUser();
      showToast('Settings saved to your profile.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceShell title="Account & Preferences" breadcrumb="Settings">
      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="font-semibold text-slate-900 dark:text-white">Academic Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className="block text-sm font-medium mb-1">Full Name</label>
              <input
                id="set-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-school" className="block text-sm font-medium mb-1">School</label>
              <input
                id="set-school"
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-class" className="block text-sm font-medium mb-1">Class</label>
              <select
                id="set-class"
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
              <label htmlFor="set-board" className="block text-sm font-medium mb-1">Board</label>
              <select
                id="set-board"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALLOWED_BOARDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-syllabus" className="block text-sm font-medium mb-1">Syllabus</label>
              <input
                id="set-syllabus"
                type="text"
                value={syllabus}
                onChange={(e) => setSyllabus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-lang" className="block text-sm font-medium mb-1">Preferred Language</label>
              <select
                id="set-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="English">English</option>
                <option value="Malayalam">Malayalam</option>
                <option value="Bilingual">English & Malayalam</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="set-bio" className="block text-sm font-medium mb-1">Bio</label>
            <textarea
              id="set-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Subjects</p>
            <div className="flex flex-wrap gap-2">
              {ALLOWED_SUBJECTS.map((s) => {
                const active = subjects.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSubject(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="font-semibold text-slate-900 dark:text-white">Privacy, Notifications & Theme</h2>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            <span>Public student profile (visible in contributor directory)</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={allowDirectMessages} onChange={(e) => setAllowDirectMessages(e.target.checked)} />
            <span>Allow classmates to send direct messages</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={notifyComments} onChange={(e) => setNotifyComments(e.target.checked)} />
            <span>Notify me on new comments & discussion replies</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={notifyLikes} onChange={(e) => setNotifyLikes(e.target.checked)} />
            <span>Notify me when students like my notes</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={notifyFollowers} onChange={(e) => setNotifyFollowers(e.target.checked)} />
            <span>Notify me on new followers</span>
          </label>
          <div className="pt-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700"
            >
              Appearance: {theme === 'light' ? 'Light Mode (Switch to Dark)' : 'Dark Mode (Switch to Light)'}
            </button>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
