import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Compass, FileText, Layers, MessageSquare, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PublicHeader, SiteFooter } from '../components/AppShell';
import { MetadataLine, SafeImage } from '../components/Common';
import type { CommunityPost, StudyGroup, StudyNote } from '../types/studora';

const POPULAR_SUBJECTS = [
  { name: 'Physics', focus: 'Optics, Mechanics & Electrostatics' },
  { name: 'Chemistry', focus: 'Organic Mechanisms & Electrochemistry' },
  { name: 'Mathematics', focus: 'Calculus, Vectors & Algebra' },
  { name: 'Biology', focus: 'Genetics, Cell Cycle & Physiology' },
  { name: 'Computer Science', focus: 'Python, SQL & Data Structures' },
  { name: 'Social Science', focus: 'Modern History & Civics' },
  { name: 'English', focus: 'Literature Analysis & Writing' },
  { name: 'Malayalam', focus: 'Prose, Grammar & Appreciation' },
];

export function LandingPage() {
  const { user, navigate, apiFetch } = useApp();
  const [featuredNotes, setFeaturedNotes] = useState<StudyNote[]>([]);
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);

  useEffect(() => {
    apiFetch<{ notes: StudyNote[] }>('/api/notes?limit=3&sort=popular')
      .then((d) => setFeaturedNotes(d.notes || []))
      .catch(() => null);
    apiFetch<{ groups: StudyGroup[] }>('/api/groups')
      .then((d) => setGroups((d.groups || []).slice(0, 3)))
      .catch(() => null);
    apiFetch<{ posts: CommunityPost[] }>('/api/posts')
      .then((d) => setPosts((d.posts || []).slice(0, 3)))
      .catch(() => null);
  }, [apiFetch]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-3">
                Classes 6–12 · Kerala State (SCERT), CBSE & ICSE
              </p>
              <h1
                className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1] font-display"
                style={{ textWrap: 'balance' }}
              >
                Your Knowledge. Your Community. Your Success.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Discover notes, share knowledge, connect with classmates and make learning easier with Studora.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate(user ? '/dashboard' : '/signup')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors whitespace-nowrap"
                >
                  <span>Start Learning</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Compass className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Explore Notes</span>
                </button>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-4 sm:gap-6 max-w-lg">
                <div>
                  <p className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white tabular-nums whitespace-nowrap">3 Boards</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">SCERT, CBSE, ICSE</p>
                </div>
                <div>
                  <p className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white tabular-nums whitespace-nowrap">Classes 6–12</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Chapter-indexed</p>
                </div>
                <div>
                  <p className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white tabular-nums whitespace-nowrap">100% Free</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Core student suite</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex"
            >
              <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm min-h-[300px] lg:min-h-[440px]">
                <SafeImage
                  src="/src/assets/images/hero_studora_study_1796396090301.jpg"
                  alt="Organized handwritten science notebook on a sunlit oak study desk"
                  fallbackTitle="Studora Collaborative Study Workspace"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent pt-16 p-6 text-white">
                  <p className="text-xs font-semibold text-indigo-200">Learn Together. Share Knowledge. Grow Together.</p>
                  <p className="mt-1 text-base font-semibold leading-snug">
                    Handwritten PDFs, structured revision guides, study circles, and exam tools in one calm workspace.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Feature Showcase */}
        <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                Built around how students actually revise
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                Focused tools for sharing handwritten notes, practicing with peers, and tracking exam readiness without distractions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 flex flex-col justify-between">
                <div>
                  <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
                  <h3 className="text-lg font-semibold font-display text-slate-900 dark:text-white">
                    Notes Sharing & Instant Preview
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-xl">
                    Upload scanned handwritten notebooks as PDFs or images, or compose clean formula sheets in our built-in editor. Filter precisely by Kerala State (SCERT), CBSE, ICSE, Class 6–12, and chapter.
                  </p>
                </div>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => navigate('/explore')}
                    className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Browse community notes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6">
                <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
                <h3 className="text-lg font-semibold font-display text-slate-900 dark:text-white">
                  Subject Study Groups
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Create public circles or invite-only classmate rooms to share notes, schedule mock sessions, and swap quizzes.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6">
                <MessageSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
                <h3 className="text-lg font-semibold font-display text-slate-900 dark:text-white">
                  Respectful Q&A Feed
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Ask conceptual doubts, share study strategies, and earn helpful contributor XP when classmates mark your answers clear.
                </p>
              </div>

              <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 flex flex-col justify-between">
                <div>
                  <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
                  <h3 className="text-lg font-semibold font-display text-slate-900 dark:text-white">
                    Flashcards, MCQ Quizzes, Planner & Optional AI Tutor
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-xl">
                    Practice active recall with flashcards and timed quizzes, manage exam countdowns with a Pomodoro timer, or use the bilingual English & Malayalam AI Assistant that clearly separates note-grounded facts from general explanations.
                  </p>
                </div>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => navigate('/ai')}
                    className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Open Study Suite</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How Studora Works */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
              How Studora works
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-4 border-t border-slate-300 dark:border-slate-700">
              <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400 mb-2">01. Select Your Syllabus</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Set your class, board, and core subjects
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Choose Class 6–12 and Kerala State (SCERT), CBSE, or ICSE so recommendations and chapters match your exams.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-300 dark:border-slate-700">
              <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400 mb-2">02. Discover & Contribute</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Preview notes before you download
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Inspect handwritten diagrams and PDFs inline, bookmark favorites, and upload your own chapter summaries to help peers.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-300 dark:border-slate-700">
              <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400 mb-2">03. Revise Together</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Track mastery through quizzes and groups
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Join study circles, test yourself with MCQ quizzes and flashcards, and stay steady with exam countdowns.
              </p>
            </div>
          </div>
        </section>

        {/* Popular Subjects */}
        <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                  Popular subjects
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Jump directly into chapter-organized materials by subject.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View all subjects
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {POPULAR_SUBJECTS.map((subj) => (
                <button
                  key={subj.name}
                  type="button"
                  onClick={() => navigate(`/explore?subject=${encodeURIComponent(subj.name)}`)}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
                >
                  <p className="font-semibold text-slate-900 dark:text-white">{subj.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subj.focus}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Student Contributions */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                Featured student contributions
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Sample peer-reviewed notes shared across Kerala State, CBSE, and ICSE syllabi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Explore library
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => navigate(`/notes/${note.id}`)}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors flex flex-col"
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
                    <h3 className="mt-2 font-semibold text-slate-900 dark:text-white line-clamp-2">
                      {note.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                      {note.description}
                    </p>
                  </div>
                  <MetadataLine
                    items={[
                      note.author?.fullName || 'Student',
                      `${note.likesCount} likes`,
                      `${note.downloadsCount} downloads`,
                    ]}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Study Group & Community Preview */}
        <section className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                  Active study groups & discussions
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Collaborate with classmates in subject-specific circles and resolve tricky numerical doubts together.
                </p>

                <div className="mt-6 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[4/3]">
                  <SafeImage
                    src="/src/assets/images/group_science_circle_1796396092222.jpg"
                    alt="Students studying together around a bright library table"
                    fallbackTitle="Study Group Circle"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                {groups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => navigate(`/groups/${g.id}`)}
                    className="w-full py-3.5 text-left flex items-center justify-between gap-4 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <div>
                      <p className="font-medium text-sm text-slate-900 dark:text-white">{g.name}</p>
                      <MetadataLine items={[g.subject, g.classLevel, g.board, `${g.memberCount || 1} members`]} />
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-semibold font-display text-slate-900 dark:text-white mb-4">
                  Recent community threads
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  {posts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => navigate('/community')}
                      className="w-full p-5 text-left hover:bg-slate-100/70 dark:hover:bg-slate-900/60 transition-colors"
                    >
                      <MetadataLine
                        items={[
                          post.postType === 'question' ? 'Question' : post.postType === 'resource' ? 'Resource' : 'Discussion',
                          post.subject,
                          post.board,
                          post.isDemo ? 'Sample content' : null,
                        ]}
                      />
                      <p className="mt-1.5 font-semibold text-slate-900 dark:text-white">{post.title}</p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{post.content}</p>
                      <div className="mt-2">
                        <MetadataLine
                          items={[
                            post.author?.fullName || 'Student',
                            `${post.likesCount} likes`,
                            `${post.replies?.length || 0} replies`,
                          ]}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-indigo-600 text-white p-6">
                <h3 className="text-xl font-bold font-display">Ready to organize your exam prep?</h3>
                <p className="mt-2 text-sm text-indigo-100">
                  Create your free Studora student account to upload notes, save bookmarks, join study groups, and track revision goals.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(user ? '/dashboard' : '/signup')}
                    className="px-4 py-2 rounded-lg text-sm font-semibold bg-white text-indigo-700 hover:bg-indigo-50 transition-colors"
                  >
                    {user ? 'Go to Dashboard' : 'Create Free Account'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="px-4 py-2 rounded-lg text-sm font-semibold border border-indigo-400 text-white hover:bg-indigo-700 transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
