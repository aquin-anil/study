import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevelAndBadges,
  computeStudyPlannerMetrics,
  filterAndSortNotes,
  generateInviteCode,
  sanitizeFilename,
  scoreQuizSubmission,
  validateSafeUrl,
} from './studoraLogic';

test('calculateLevelAndBadges computes level and unlocks milestone badges', () => {
  const res = calculateLevelAndBadges(165, [], {
    notesCount: 1,
    answersCount: 2,
    helpfulCount: 0,
  });
  assert.equal(res.level, 2);
  assert.equal(res.xpInCurrentLevel, 65);
  assert.ok(res.badges.includes('first_note'));
  assert.ok(res.badges.includes('helpful_peer'));
  assert.ok(res.badges.includes('knowledge_builder'));
  assert.equal(res.newlyEarned.length, 3);
});

test('filterAndSortNotes filters by board, class, subject, search and sorts by popularity', () => {
  const sample = [
    {
      id: 1,
      title: 'Ray Optics Notes',
      description: 'Lens formula and prism derivation',
      subject: 'Physics',
      classLevel: 'Class 12',
      board: 'Kerala State',
      chapter: 'Chapter 9: Ray Optics',
      tags: ['optics', 'scert'],
      likesCount: 12,
      downloadsCount: 8,
      viewsCount: 50,
      createdAt: '2026-11-01T10:00:00Z',
    },
    {
      id: 2,
      title: 'Electrostatics Summary',
      description: 'Gauss law applications',
      subject: 'Physics',
      classLevel: 'Class 12',
      board: 'CBSE',
      chapter: 'Chapter 1: Electric Charges',
      tags: ['cbse', 'ncert'],
      likesCount: 25,
      downloadsCount: 14,
      viewsCount: 80,
      createdAt: '2026-11-02T10:00:00Z',
    },
  ];

  const keralaOnly = filterAndSortNotes(sample, { board: 'Kerala State', subject: 'Physics' });
  assert.equal(keralaOnly.length, 1);
  assert.equal(keralaOnly[0].id, 1);

  const popular = filterAndSortNotes(sample, { sort: 'popular' });
  assert.equal(popular[0].id, 2);

  const searchPrism = filterAndSortNotes(sample, { search: 'prism' });
  assert.equal(searchPrism.length, 1);
  assert.equal(searchPrism[0].id, 1);
});

test('scoreQuizSubmission evaluates answers and caps XP fairly', () => {
  const questions = [
    {
      id: 'q1',
      question: 'SI unit of power of a lens?',
      options: ['Watt', 'Dioptre', 'Joule', 'Tesla'],
      correctIndex: 1,
      explanation: 'Power of a lens is measured in Dioptre (D).',
    },
    {
      id: 'q2',
      question: 'Focal length of plane mirror?',
      options: ['0', '1 m', 'Infinity', '-1 m'],
      correctIndex: 2,
      explanation: 'A plane mirror has infinite radius of curvature.',
    },
  ];

  const scored = scoreQuizSubmission(questions, [1, 0]);
  assert.equal(scored.score, 1);
  assert.equal(scored.total, 2);
  assert.equal(scored.percentage, 50);
  assert.equal(scored.results[0].isCorrect, true);
  assert.equal(scored.results[1].isCorrect, false);
  assert.equal(scored.xpEarned, 9);
});

test('computeStudyPlannerMetrics computes days remaining and syllabus completion', () => {
  const metrics = computeStudyPlannerMetrics(
    [
      { completed: true, dueDate: '2026-12-03' },
      { completed: false, dueDate: '2026-12-02' },
      { completed: false, dueDate: '2026-12-10' },
    ],
    [
      { title: 'Physics Model Exam', subject: 'Physics', examDate: '2026-12-14' },
      { title: 'Past Exam', subject: 'Maths', examDate: '2026-12-01' },
    ],
    [
      { chaptersTotal: 10, chaptersRevised: 6 },
      { chaptersTotal: 10, chaptersRevised: 4 },
    ],
    '2026-12-04'
  );

  assert.equal(metrics.completedTasks, 1);
  assert.equal(metrics.pendingTasks, 2);
  assert.equal(metrics.overdueTasks, 1);
  assert.equal(metrics.overallRevisionPercent, 50);
  assert.equal(metrics.upcomingExams.length, 1);
  assert.equal(metrics.upcomingExams[0].daysRemaining, 10);
});

test('validateSafeUrl, sanitizeFilename, and generateInviteCode enforce safety', () => {
  assert.equal(validateSafeUrl('https://ncert.nic.in/textbook.pdf'), true);
  assert.equal(validateSafeUrl('javascript:alert(1)'), false);
  assert.equal(validateSafeUrl('data:text/html,<script>'), false);
  assert.equal(sanitizeFilename('../../etc/passwd'), '.._.._etc_passwd');
  const code = generateInviteCode(6);
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);
});
