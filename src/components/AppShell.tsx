import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  BrainCircuit,
  CalendarClock,
  Compass,
  FileUp,
  HelpCircle,
  LayoutDashboard,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${
            t.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : t.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
          }`}
        >
          <span>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss message"
            className="opacity-60 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function PublicHeader() {
  const { user, navigate, currentPath } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 font-display"
        >
          Studora
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a
            href="/explore"
            onClick={(e) => {
              e.preventDefault();
              navigate('/explore');
            }}
            className={`hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/explore' ? 'text-indigo-600 dark:text-indigo-400' : ''
            }`}
          >
            Explore Notes
          </a>
          <a
            href="/groups"
            onClick={(e) => {
              e.preventDefault();
              navigate('/groups');
            }}
            className={`hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/groups' ? 'text-indigo-600 dark:text-indigo-400' : ''
            }`}
          >
            Study Groups
          </a>
          <a
            href="/community"
            onClick={(e) => {
              e.preventDefault();
              navigate('/community');
            }}
            className={`hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/community' ? 'text-indigo-600 dark:text-indigo-400' : ''
            }`}
          >
            Community
          </a>
          <a
            href="/flashcards"
            onClick={(e) => {
              e.preventDefault();
              navigate('/flashcards');
            }}
            className={`hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/flashcards' ? 'text-indigo-600 dark:text-indigo-400' : ''
            }`}
          >
            Study Tools
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => navigate(user ? '/dashboard' : '/signup')}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Open Dashboard' : 'Start Learning'}
          </button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { navigate, theme, toggleTheme } = useApp();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-2">
            <p className="text-lg font-bold font-display text-slate-900 dark:text-white">Studora</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Learn Together. Share Knowledge. Grow Together.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-500 pt-1">
              Classes 6–12 · Kerala State (SCERT), CBSE & ICSE
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-slate-900 dark:text-slate-100">Learning Hub</p>
            <div className="flex flex-col gap-1.5 text-slate-600 dark:text-slate-400">
              <button type="button" onClick={() => navigate('/explore')} className="text-left hover:text-indigo-600">
                Explore Notes
              </button>
              <button type="button" onClick={() => navigate('/groups')} className="text-left hover:text-indigo-600">
                Study Groups
              </button>
              <button type="button" onClick={() => navigate('/community')} className="text-left hover:text-indigo-600">
                Community Feed
              </button>
              <button type="button" onClick={() => navigate('/ai')} className="text-left hover:text-indigo-600">
                AI Study Assistant
              </button>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-slate-900 dark:text-slate-100">Study Tools</p>
            <div className="flex flex-col gap-1.5 text-slate-600 dark:text-slate-400">
              <button type="button" onClick={() => navigate('/flashcards')} className="text-left hover:text-indigo-600">
                Flashcards
              </button>
              <button type="button" onClick={() => navigate('/quizzes')} className="text-left hover:text-indigo-600">
                MCQ Quizzes
              </button>
              <button type="button" onClick={() => navigate('/planner')} className="text-left hover:text-indigo-600">
                Study Planner & Pomodoro
              </button>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-slate-900 dark:text-slate-100">Support & Legal</p>
            <div className="flex flex-col gap-1.5 text-slate-600 dark:text-slate-400">
              <button type="button" onClick={() => navigate('/help')} className="text-left hover:text-indigo-600">
                Help and Support
              </button>
              <button type="button" onClick={() => navigate('/privacy')} className="text-left hover:text-indigo-600">
                Privacy Policy
              </button>
              <button type="button" onClick={() => navigate('/terms')} className="text-left hover:text-indigo-600">
                Terms and Conditions
              </button>
            </div>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-slate-100 dark:border-slate-900 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Studora. Core student learning features remain free for all learners.</p>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300"
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}

export function WorkspaceShell({
  title,
  breadcrumb,
  children,
}: {
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}) {
  const { user, currentPath, navigate, theme, toggleTheme, logout, unreadNotifications, unreadMessages } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navGroups = [
    {
      label: 'Learn & Share',
      items: [
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/explore', label: 'Explore Notes', icon: Compass },
        { path: '/upload', label: 'Upload Notes', icon: FileUp },
        { path: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
      ],
    },
    {
      label: 'Collaborate',
      items: [
        { path: '/groups', label: 'Study Groups', icon: Users },
        { path: '/community', label: 'Community Feed', icon: MessageSquare },
        { path: '/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
        { path: '/messages', label: 'Messages', icon: MessageSquare, badge: unreadMessages },
      ],
    },
    {
      label: 'Study Suite',
      items: [
        { path: '/ai', label: 'AI Study Assistant', icon: BrainCircuit },
        { path: '/flashcards', label: 'Flashcards', icon: Layers },
        { path: '/quizzes', label: 'Quizzes', icon: ListChecks },
        { path: '/planner', label: 'Study Planner', icon: CalendarClock },
      ],
    },
    {
      label: 'Account',
      items: [
        { path: '/profile', label: 'Student Profile', icon: User },
        { path: '/settings', label: 'Settings', icon: Settings },
        { path: '/help', label: 'Help & Support', icon: HelpCircle },
        ...(user?.role === 'admin' ? [{ path: '/admin', label: 'Admin Console', icon: ShieldCheck }] : []),
      ],
    },
  ];

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
            if (isMobile) setMobileOpen(false);
          }}
          className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
        >
          {collapsed && !isMobile ? 'S' : 'Studora'}
        </a>
        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            {(!collapsed || isMobile) && (
              <p className="px-2.5 mb-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.path || (item.path !== '/' && currentPath.startsWith(item.path + '/'));
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      if (isMobile) setMobileOpen(false);
                    }}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </span>
                    {(!collapsed || isMobile) && typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="text-xs font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        {user ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{user.fullName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  Lvl {user.level} · {user.xp} XP
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              navigate('/login');
              if (isMobile) setMobileOpen(false);
            }}
            className="w-full py-2 px-3 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {collapsed && !isMobile ? 'In' : 'Sign In'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full z-10">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {breadcrumb && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{breadcrumb}</p>
              )}
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate font-display">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/upload')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <FileUp className="w-4 h-4" />
              <span className="hidden sm:inline">Upload Notes</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
