import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ToastContainer } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, SignUpPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { ExploreNotesPage } from './pages/ExploreNotesPage';
import { NoteDetailPage } from './pages/NoteDetailPage';
import { UploadNotePage } from './pages/UploadNotePage';
import { GroupDetailPage, StudyGroupsPage } from './pages/StudyGroupsPages';
import { CommunityFeedPage, CreatePostPage } from './pages/CommunityPages';
import { AiAssistantPage, FlashcardsPage, QuizzesPage, StudyPlannerPage } from './pages/ToolsPages';
import {
  BookmarksPage,
  MessagesPage,
  NotificationsPage,
  ProfilePage,
  SettingsPage,
} from './pages/AccountPages';
import {
  AdminDashboardPage,
  HelpSupportPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/AdminAndLegalPages';

function StudoraRouter() {
  const { currentPath } = useApp();
  const path = currentPath.split('?')[0];

  if (path === '/' || path === '') return <LandingPage />;
  if (path === '/login') return <LoginPage />;
  if (path === '/signup') return <SignUpPage />;
  if (path === '/dashboard') return <DashboardPage />;
  if (path === '/explore') return <ExploreNotesPage />;
  if (path.startsWith('/notes/')) {
    const id = Number(path.replace('/notes/', ''));
    return <NoteDetailPage noteId={Number.isNaN(id) ? 1 : id} />;
  }
  if (path === '/upload') return <UploadNotePage />;
  if (path === '/groups') return <StudyGroupsPage />;
  if (path.startsWith('/groups/')) {
    const id = Number(path.replace('/groups/', ''));
    return <GroupDetailPage groupId={Number.isNaN(id) ? 1 : id} />;
  }
  if (path === '/community') return <CommunityFeedPage />;
  if (path === '/create-post') return <CreatePostPage />;
  if (path === '/profile') return <ProfilePage />;
  if (path.startsWith('/profile/')) {
    const id = Number(path.replace('/profile/', ''));
    return <ProfilePage profileId={Number.isNaN(id) ? undefined : id} />;
  }
  if (path === '/bookmarks') return <BookmarksPage />;
  if (path === '/ai') return <AiAssistantPage />;
  if (path === '/flashcards') return <FlashcardsPage />;
  if (path === '/quizzes') return <QuizzesPage />;
  if (path === '/planner') return <StudyPlannerPage />;
  if (path === '/notifications') return <NotificationsPage />;
  if (path === '/messages') return <MessagesPage />;
  if (path === '/settings') return <SettingsPage />;
  if (path === '/admin') return <AdminDashboardPage />;
  if (path === '/help') return <HelpSupportPage />;
  if (path === '/privacy') return <PrivacyPolicyPage />;
  if (path === '/terms') return <TermsPage />;

  return <LandingPage />;
}

export default function App() {
  return (
    <AppProvider>
      <StudoraRouter />
      <ToastContainer />
    </AppProvider>
  );
}
