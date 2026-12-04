import React, { useState } from 'react';
import { FileUp, Upload } from 'lucide-react';
import { WorkspaceShell } from '../components/AppShell';
import { EmptyState } from '../components/Common';
import { useApp } from '../context/AppContext';
import { ALLOWED_BOARDS, ALLOWED_CLASSES, ALLOWED_SUBJECTS } from '../utils/studoraLogic';

export function UploadNotePage() {
  const { user, authLoading, apiFetch, navigate, showToast } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [classLevel, setClassLevel] = useState(user?.classLevel || 'Class 12');
  const [board, setBoard] = useState(user?.board || 'Kerala State');
  const [syllabus, setSyllabus] = useState(user?.syllabus || 'SCERT Kerala');
  const [chapter, setChapter] = useState('');
  const [tags, setTags] = useState('');
  const [contentBody, setContentBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [allowDownload, setAllowDownload] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!authLoading && !user) {
    return (
      <WorkspaceShell title="Upload Study Notes" breadcrumb="Notes Sharing">
        <EmptyState
          title="Sign in to share notes with classmates"
          description="Upload handwritten PDFs, notebook photos, or write structured revision sheets and earn contributor XP."
          actionLabel="Sign In"
          onAction={() => navigate('/login')}
        />
      </WorkspaceShell>
    );
  }

  const insertSnippet = (snippet: string) => {
    setContentBody((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!file && !contentBody.trim()) {
      setError('Please attach a PDF/image file or write rich-text study notes below.');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('subject', subject);
      formData.append('classLevel', classLevel);
      formData.append('board', board);
      formData.append('syllabus', syllabus);
      formData.append('chapter', chapter);
      formData.append('tags', tags);
      formData.append('contentBody', contentBody);
      formData.append('allowDownload', String(allowDownload));
      if (file) formData.append('file', file);

      const res = await apiFetch<{ note: { id: number } }>('/api/notes', {
        method: 'POST',
        body: formData,
      });
      showToast('Note published! +30 XP earned.', 'success');
      navigate(`/notes/${res.note.id}`);
    } catch (err: any) {
      setError(err.message || 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceShell title="Upload Study Notes" breadcrumb="Notes Sharing Community">
      <div className="max-w-3xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">Share a Study Note</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Upload handwritten notes (PDF, PNG, JPG, WEBP up to 10 MB) or compose structured study notes directly.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="note-title" className="block text-sm font-medium mb-1">Title</label>
            <input
              id="note-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Electromagnetic Induction Complete Derivation Sheet"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="note-subject" className="block text-sm font-medium mb-1">Subject</label>
              <select
                id="note-subject"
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
              <label htmlFor="note-class" className="block text-sm font-medium mb-1">Class</label>
              <select
                id="note-class"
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
              <label htmlFor="note-board" className="block text-sm font-medium mb-1">Board</label>
              <select
                id="note-board"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="note-chapter" className="block text-sm font-medium mb-1">Chapter</label>
              <input
                id="note-chapter"
                type="text"
                required
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g. Chapter 6: Electromagnetic Induction"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="note-syllabus" className="block text-sm font-medium mb-1">Syllabus Reference</label>
              <input
                id="note-syllabus"
                type="text"
                value={syllabus}
                onChange={(e) => setSyllabus(e.target.value)}
                placeholder="SCERT Kerala / NCERT / CISCE"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="note-desc" className="block text-sm font-medium mb-1">Summary Description</label>
            <textarea
              id="note-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what topics, diagrams, or solved numericals are covered..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="note-file" className="block text-sm font-medium mb-1.5">
              Handwritten Notes File (PDF or Image, Optional)
            </label>
            <label
              htmlFor="note-file"
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-6 cursor-pointer hover:border-indigo-500 transition-colors"
            >
              <Upload className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-2" />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {file ? file.name : 'Choose a PDF, PNG, JPG, or WEBP file'}
              </span>
              <span className="text-xs text-slate-500 mt-1">Maximum file size: 10 MB</span>
              <input
                id="note-file"
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="note-editor" className="text-sm font-medium">
                Rich-Text Study Notes Editor
              </label>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => insertSnippet('## Key Concept\n')}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  + Heading
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('- Point 1\n- Point 2')}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  + Bullet List
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('Formula: E = -dΦ/dt')}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  + Formula
                </button>
              </div>
            </div>
            <textarea
              id="note-editor"
              rows={7}
              value={contentBody}
              onChange={(e) => setContentBody(e.target.value)}
              placeholder="Write definitions, formulas, derivations, or important exam points..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-mono"
            />
          </div>

          <div>
            <label htmlFor="note-tags" className="block text-sm font-medium mb-1">Tags (comma separated)</label>
            <input
              id="note-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. derivations, board-exam, quick-revision"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={allowDownload}
              onChange={(e) => setAllowDownload(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>Allow other students to download this note</span>
          </label>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
            >
              <FileUp className="w-4 h-4" />
              <span>{submitting ? 'Publishing...' : 'Publish Note'}</span>
            </button>
          </div>
        </form>
      </div>
    </WorkspaceShell>
  );
}
