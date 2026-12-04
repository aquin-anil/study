import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Copy, Lock, Plus, Users } from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { EmptyState, MetadataLine, SkeletonCard } from '../components/Common';
import { useApp } from '../context/AppContext';
import type { StudyGroup, StudyGroupItem } from '../types/studora';
import { ALLOWED_BOARDS, ALLOWED_CLASSES, ALLOWED_SUBJECTS } from '../utils/studoraLogic';

export function StudyGroupsPage() {
  const { apiFetch, navigate, user, showToast } = useApp();
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'Class 12');
  const [board, setBoard] = useState(user?.board || 'Kerala State');
  const [isPrivate, setIsPrivate] = useState(false);

  const loadGroups = () => {
    setLoading(true);
    apiFetch<{ groups: StudyGroup[] }>('/api/groups')
      .then((d) => setGroups(d.groups || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!inviteCode.trim()) return;
    try {
      const res = await apiFetch<{ group: StudyGroup }>('/api/groups/join', {
        method: 'POST',
        body: JSON.stringify({ inviteCode }),
      });
      showToast(`Joined ${res.group.name}`, 'success');
      setInviteCode('');
      navigate(`/groups/${res.group.id}`);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await apiFetch<{ group: StudyGroup }>('/api/groups', {
        method: 'POST',
        body: JSON.stringify({ name, description, subject, classLevel, board, isPrivate }),
      });
      showToast('Study group created! +20 XP earned.', 'success');
      setShowCreate(false);
      navigate(`/groups/${res.group.id}`);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WorkspaceShell title="Study Groups" breadcrumb="Collaborative Learning Circles">
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <form onSubmit={handleJoinByCode} className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              aria-label="Group invitation code"
              placeholder="Enter invite code (e.g. SCERT12)"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono uppercase"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Join with Code
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              if (!user) navigate('/login');
              else setShowCreate((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap self-start lg:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Close Form' : 'Create Study Group'}</span>
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreateGroup}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Create New Study Group</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="grp-name" className="block text-sm font-medium mb-1">Group Name</label>
                <input
                  id="grp-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Class 12 Physics Doubt Clearing"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="grp-subject" className="block text-sm font-medium mb-1">Subject</label>
                <select
                  id="grp-subject"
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
                <label htmlFor="grp-class" className="block text-sm font-medium mb-1">Class</label>
                <select
                  id="grp-class"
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
                <label htmlFor="grp-board" className="block text-sm font-medium mb-1">Board</label>
                <select
                  id="grp-board"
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
              <label htmlFor="grp-desc" className="block text-sm font-medium mb-1">Description</label>
              <textarea
                id="grp-desc"
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will classmates collaborate on in this group?"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              <span>Private group (visible only via invitation code)</span>
            </label>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-lg text-sm border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white">
                Create Group
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            title="No study groups yet"
            description="Start a subject study circle and invite classmates using a shareable code."
            actionLabel="Create Study Group"
            onAction={() => setShowCreate(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <MetadataLine
                    items={[
                      g.subject,
                      g.classLevel,
                      g.board,
                      g.isPrivate ? 'Private' : 'Public',
                      g.isDemo ? 'Sample content' : null,
                    ]}
                  />
                  <h3 className="mt-2 font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {g.isPrivate && <Lock className="w-3.5 h-3.5 text-slate-400" />}
                    <span>{g.name}</span>
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-3">{g.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 tabular-nums">
                    <Users className="w-3.5 h-3.5" />
                    {g.memberCount || 1} members · <span className="font-mono">{g.inviteCode}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/groups/${g.id}`)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    {g.isMember ? 'Open Room' : 'View Group'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}

export function GroupDetailPage({ groupId }: { groupId: number }) {
  const { apiFetch, navigate, user, showToast } = useApp();
  const [group, setGroup] = useState<StudyGroup | null>(null);
  const [items, setItems] = useState<StudyGroupItem[]>([]);
  const [members, setMembers] = useState<Array<{ id: number; role: string; user: { id: number; fullName: string } | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'announcement' | 'discussion' | 'resource' | 'session'>('all');

  const [itemType, setItemType] = useState<'discussion' | 'announcement' | 'resource' | 'session'>('discussion');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');

  const loadDetail = () => {
    setLoading(true);
    apiFetch<{ group: StudyGroup; items: StudyGroupItem[]; members: any[] }>(`/api/groups/${groupId}`)
      .then((d) => {
        setGroup(d.group);
        setItems(d.items || []);
        setMembers(d.members || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDetail();
  }, [groupId]);

  const handleJoin = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await apiFetch('/api/groups/join', {
        method: 'POST',
        body: JSON.stringify({ groupId }),
      });
      showToast('Joined study group!', 'success');
      loadDetail();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handlePostItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ item: StudyGroupItem }>(`/api/groups/${groupId}/items`, {
        method: 'POST',
        body: JSON.stringify({ itemType, title, content, scheduledAt }),
      });
      setItems((prev) => [res.item, ...prev]);
      setTitle('');
      setContent('');
      setScheduledAt('');
      showToast('Posted to group.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const filteredItems = items.filter((it) => activeTab === 'all' || it.itemType === activeTab);

  return (
    <WorkspaceShell title={group?.name || 'Study Group'} breadcrumb="Study Groups / Room">
      {loading ? (
        <SkeletonCard />
      ) : !group ? (
        <EmptyState
          title="Study group unavailable"
          description="This group may be private or does not exist."
          actionLabel="Back to Groups"
          onAction={() => navigate('/groups')}
        />
      ) : (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigate('/groups')}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Study Groups</span>
          </button>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <MetadataLine items={[group.subject, group.classLevel, group.board, `${group.memberCount} members`]} />
              <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">{group.name}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{group.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(group.inviteCode);
                  showToast(`Invite code ${group.inviteCode} copied.`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Code: {group.inviteCode}</span>
              </button>
              {!group.isMember && (
                <button
                  type="button"
                  onClick={handleJoin}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Join Group
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-5">
              {group.isMember && (
                <form
                  onSubmit={handlePostItem}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Share with group</h3>
                    <select
                      aria-label="Group post type"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value as any)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs"
                    >
                      <option value="discussion">Topic Discussion</option>
                      <option value="announcement">Announcement</option>
                      <option value="resource">Shared Note / Resource</option>
                      <option value="session">Study Session</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Title (e.g. Friday Mock Paper Review)"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  {itemType === 'session' && (
                    <input
                      type="text"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      placeholder="Session date & time (e.g. Saturday 6:00 PM IST)"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  )}
                  <textarea
                    rows={2}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write details, questions, or resource notes..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                  <div className="flex justify-end">
                    <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white">
                      Post to Group
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/60 dark:bg-slate-800/70 w-fit">
                {(['all', 'announcement', 'discussion', 'resource', 'session'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                      activeTab === tab
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {filteredItems.length === 0 ? (
                <EmptyState
                  title="No group activity in this tab yet"
                  description="Start a topic discussion, post an announcement, or schedule a collaborative study session."
                />
              ) : (
                <div className="space-y-3">
                  {filteredItems.map((it) => (
                    <div
                      key={it.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2"
                    >
                      <MetadataLine
                        items={[
                          it.itemType.toUpperCase(),
                          it.author?.fullName || 'Member',
                          it.scheduledAt ? `Scheduled: ${it.scheduledAt}` : null,
                          new Date(it.createdAt).toLocaleDateString(),
                        ]}
                      />
                      <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        {it.itemType === 'session' && <Calendar className="w-4 h-4 text-indigo-600" />}
                        <span>{it.title}</span>
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">{it.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-3">
                  Group Tools & Quizzes
                </h3>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => navigate('/flashcards')}
                    className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-sm hover:border-indigo-400"
                  >
                    Practice Group Flashcards
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/quizzes')}
                    className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-sm hover:border-indigo-400"
                  >
                    Take Group MCQ Quizzes
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-3">
                  Members ({members.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => m.user && navigate(`/profile/${m.user.id}`)}
                      className="w-full py-2 text-left flex items-center justify-between text-sm hover:text-indigo-600"
                    >
                      <span>{m.user?.fullName || 'Student'}</span>
                      <span className="text-xs text-slate-400 capitalize">{m.role}</span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
