<div align="center">

# Studora

**Learn Together. Share Knowledge. Grow Together.**

A full-stack collaborative learning and notes-sharing platform built for Class 6–12 students across **Kerala State (SCERT)**, **CBSE**, and **ICSE** curricula.

<p>
  <a href="https://v0-studycricle.vercel.app/">
    <img src="https://img.shields.io/badge/Live_Preview-Studora-06B6D4?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Preview" />
  </a>
  <img src="https://img.shields.io/badge/React-19.0-0F172A?style=for-the-badge&logo=react&logoColor=06B6D4" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0-0F172A?style=for-the-badge&logo=typescript&logoColor=3B82F6" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-4.21-0F172A?style=for-the-badge&logo=express&logoColor=E2E8F0" alt="Express" />
  <img src="https://img.shields.io/badge/PostgreSQL-Drizzle_ORM-0F172A?style=for-the-badge&logo=postgresql&logoColor=38BDF8" alt="PostgreSQL and Drizzle ORM" />
</p>

<p>
  <a href="#project-overview">Overview</a> •
  <a href="#screenshots--preview">Preview</a> •
  <a href="#features">Features</a> •
  <a href="#installation--setup">Setup</a> •
  <a href="#api-documentation">API Reference</a> •
  <a href="#roadmap">Roadmap</a>
</p>

</div>

---

## Project Overview

**Studora** centralizes peer-to-peer academic note sharing, structured revision tools, and syllabus-aligned collaboration in a single workspace tailored to Indian school students (**Classes 6–12**).

### Problem Solved

School students across Kerala State (SCERT), CBSE, and ICSE frequently rely on fragmented chat threads, unindexed drives, and unstructured file shares to exchange handwritten notes and exam prep materials. Searching by specific chapter, board, or class level is difficult, and revision workflows (flashcards, practice tests, study timers, and Q&A) live in disconnected apps.

### Target Audience & Value

- **Students (Classes 6–12)**: Discover and preview PDFs, scanned handwritten images, and formatted study sheets indexed by board, class, subject, and chapter.
- **Peer Study Circles**: Form public or invite-code-protected study groups to organize announcements, shared notes, study sessions, and quizzes.
- **Moderators & Curriculum Admins**: Review content reports, curate featured notes, manage subject catalogs, and maintain audit logs through role-based administration.

---

## Screenshots & Preview

> **Live Preview:** [https://v0-studycricle.vercel.app/](https://v0-studycricle.vercel.app/)

<table>
  <tr>
    <td align="center" width="50%">
      <img src=".playwright-cli/r2-desktop.png" alt="Studora Landing Page (Desktop)" width="100%" />
      <br />
      <sub><strong>Landing Page (Desktop 1440×900)</strong> — Curriculum overview and featured notes</sub>
    </td>
    <td align="center" width="50%">
      <img src=".playwright-cli/r2-explore.png" alt="Explore Notes Library" width="100%" />
      <br />
      <sub><strong>Explore Notes</strong> — Board, class, subject, and chapter filtering</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src=".playwright-cli/r1-workspace.png" alt="Student Dashboard" width="100%" />
      <br />
      <sub><strong>Student Dashboard</strong> — Syllabus recommendations, recent notes, and exam stats</sub>
    </td>
    <td align="center" width="50%">
      <img src=".playwright-cli/r1-dark.png" alt="Study Planner Dark Mode" width="100%" />
      <br />
      <sub><strong>Study Planner & Focus Suite (Dark Theme)</strong> — Pomodoro timer, goals, and countdowns</sub>
    </td>
  </tr>
</table>

<details>
<summary>Mobile Responsive Preview (390×844)</summary>
<br />
<p align="center">
  <img src=".playwright-cli/r2-mobile.png" alt="Studora Mobile View" width="320" />
</p>
</details>

---

## Features

### Implemented Features

#### Authentication & Student Profiles
- Email/password registration and login using `scrypt` salted password hashing (`node:crypto`) and signed `HttpOnly` session cookies (`st_*` HMAC-SHA256 tokens).
- Google Sign-In verified server-side via Firebase Admin SDK (`firebase-admin`) and client-side Firebase Authentication (`firebase`).
- Customizable student profiles with avatar, bio, school, class (`Class 6`–`Class 12`), board (`Kerala State`, `CBSE`, `ICSE`), syllabus, preferred language, academic subjects, and interests.
- Public/private profile visibility controls, follower/following relationships, user blocking, and granular notification/DM privacy preferences.

#### Notes Sharing Community
- Upload handwritten notes as PDFs or images (`PNG`, `JPG`, `WEBP` up to 10 MB via `multer`) or author formatted study sheets directly in the editor.
- Filter and search across **Board**, **Class**, **Subject**, **Chapter**, and tags with sorting by *Recently Uploaded*, *Most Liked*, *Most Downloaded*, and *Most Popular*.
- Inline preview for PDFs, images, and text sheets before downloading, plus author-controlled download permissions.
- Likes, bookmarks, comment threads, public share links, content reporting, and author edit/delete controls.

#### Study Groups & Community Feed
- Public and invite-code-gated private study groups (`6-character` cryptographic invite codes).
- Group workspace supporting discussions, announcements, collaborative study sessions, and linked notes or quizzes.
- Educational Q&A and resource feed with subject/post-type filters, threaded replies, likes, and author-endorsed helpful answer markers.

#### Study Suite & Optional AI Study Assistant
- **Flashcards**: Create subject decks, add cards with hints, and track per-card mastery counts.
- **MCQ Quizzes**: Build timed multiple-choice practice tests with automatic scoring, explanations, and XP rewards.
- **Study Planner**: Interactive 25m/5m Pomodoro focus timer, daily study minute goals and streaks, to-do/revision checklist, exam countdowns, and subject-wise chapter progress tracking.
- **AI Study Assistant** *(requires `GEMINI_API_KEY`)*: Optional Gemini-powered tutor (`@google/genai`) supporting English and Malayalam responses across 8 study modes (concept explanation, summarization, revision guides, flashcards, practice quizzes, mistake hints, and note-grounded Q&A), explicitly separating source-based points from general curriculum explanations.

#### Gamification, Messaging & Moderation
- Positive contribution XP system (`+30 XP` note upload, `+15 XP` discussion/reply/deck, `+20 XP` helpful answer/study group/quiz creation) with automatic level progression and milestone badges.
- Real-time-fetched in-app notifications (likes, comments, replies, followers, group announcements, unlocked badges) and direct messaging honoring DM privacy settings and block lists.
- Role-based Admin & Moderation Console (`/admin`) with platform analytics, content report resolution, account suspension, featured note curation, subject/badge catalog management, and moderation audit history.

### Planned Features

- Automated end-to-end integration test suite covering API routes against a test PostgreSQL instance.
- Dedicated CI/CD workflow configuration and containerized deployment manifests.
- Pagination and filtering enhancements for group resource archives and direct message search.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | ![React](https://img.shields.io/badge/React_19-0F172A?style=flat-square&logo=react&logoColor=06B6D4) ![TypeScript](https://img.shields.io/badge/TypeScript-0F172A?style=flat-square&logo=typescript&logoColor=3B82F6) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8) ![Motion](https://img.shields.io/badge/Motion-0F172A?style=flat-square&logoColor=white) ![Lucide](https://img.shields.io/badge/Lucide_React-0F172A?style=flat-square&logoColor=white) |
| **Build & Tooling** | ![Vite](https://img.shields.io/badge/Vite_8-0F172A?style=flat-square&logo=vite&logoColor=646CFF) ![tsx](https://img.shields.io/badge/tsx-0F172A?style=flat-square&logo=tsnode&logoColor=3178C6) ![ESBuild](https://img.shields.io/badge/ESBuild-0F172A?style=flat-square&logo=esbuild&logoColor=FFCF00) |
| **Backend & Storage** | ![Node.js](https://img.shields.io/badge/Node.js_22-0F172A?style=flat-square&logo=nodedotjs&logoColor=5FA04E) ![Express](https://img.shields.io/badge/Express_4-0F172A?style=flat-square&logo=express&logoColor=white) ![Multer](https://img.shields.io/badge/Multer-0F172A?style=flat-square&logoColor=white) |
| **Database & ORM** | ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-0F172A?style=flat-square&logo=postgresql&logoColor=38BDF8) ![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0F172A?style=flat-square&logo=drizzle&logoColor=C5F74F) |
| **Auth & AI** | ![Firebase](https://img.shields.io/badge/Firebase_Auth_%26_Admin-0F172A?style=flat-square&logo=firebase&logoColor=FFCA28) ![Google Gemini](https://img.shields.io/badge/%40google%2Fgenai-0F172A?style=flat-square&logo=googlegemini&logoColor=4285F4) |
| **Testing** | ![Node Test](https://img.shields.io/badge/node%3Atest-0F172A?style=flat-square&logo=nodedotjs&logoColor=5FA04E) |

---

## Installation & Setup

### Prerequisites

- **Node.js** `v22+` (verified on `v22.23.5`)
- **npm** (or `bun` — a `bun.lock` lockfile is present)
- **PostgreSQL** database instance (e.g., Cloud SQL PostgreSQL or local PostgreSQL)
- **Firebase project** with Authentication (Google Sign-In enabled) configured in `firebase-applet-config.json`
- *(Optional)* **Google Gemini API key** for the AI Study Assistant

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd <repository-directory>
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and populate your PostgreSQL, session, and optional Gemini settings (see [Environment Variables](#environment-variables)).

```bash
cp .env.example .env
```

Ensure `firebase-applet-config.json` is present in the project root with your Firebase web app configuration (`apiKey`, `authDomain`, `projectId`, etc.).

### 4. Push the Database Schema

Push the 28-table PostgreSQL schema defined in `src/db/schema.ts` using Drizzle Kit:

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

> Sample curriculum catalogs, badges, demo student authors, sample notes, study groups, community threads, flashcards, and a diagnostic quiz are seeded automatically and idempotently on first API request (`ensureSampleSeeded()`), tagged with `isDemo: true`.

### 5. Run Unit Tests & Type Checking

```bash
npx tsx --test src/utils/studoraLogic.test.ts
npm run lint
```

### 6. Start Development Server

Starts Express with Vite middleware mounted on port `3000`:

```bash
npm run dev
```

Visit `http://localhost:3000`.

### 7. Production Build & Startup

```bash
npm run build
NODE_ENV=production npm run start
```

---

## Environment Variables

### `.env.example`

```env
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# Optional AI Study Assistant configuration
AI_PROVIDER="gemini"
AI_MODEL="gemini-4-hydrogen"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

### Complete Variable Reference

| Variable | Required | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `SQL_HOST` | Yes | — | PostgreSQL host address used by `pg.Pool` and Drizzle Kit |
| `SQL_USER` | Yes | — | Runtime database user used by the application server |
| `SQL_PASSWORD` | Yes | — | Runtime database password used by the application server |
| `SQL_DB_NAME` | Yes | — | PostgreSQL database name |
| `SQL_ADMIN_USER` | Schema Push | — | Admin database user required by `src/db/drizzle.config.ts` |
| `SQL_ADMIN_PASSWORD` | Schema Push | — | Admin database password required by `src/db/drizzle.config.ts` |
| `SESSION_SECRET` | Recommended | Ephemeral random hex | HMAC secret for signing `studora_session` cookies and `st_*` bearer tokens |
| `GEMINI_API_KEY` | Optional | — | Enables `/api/ai/assist` via `@google/genai` (returns `503` notice if unset) |
| `AI_PROVIDER` | Optional | `gemini` | AI provider identifier |
| `AI_MODEL` | Optional | `gemini-4-hydrogen` | Gemini model ID invoked by the AI Study Assistant |
| `APP_URL` | Optional | — | Hosted application base URL |
| `PORT` | Optional | `3000` | HTTP port bound by Express (`0.0.0.0`) |
| `NODE_ENV` | Production | `development` | Set to `production` to serve static files from `dist/` instead of Vite middleware |

---

## Project Structure

```text
.
├── .env.example                 # Environment variable template
├── firebase-applet-config.json  # Firebase project & Auth client configuration
├── index.html                   # SPA HTML entry point and OpenGraph metadata
├── metadata.json                # Application manifest and capabilities
├── package.json                 # Scripts and dependency declarations
├── server.ts                    # Express server, static/Vite middleware, and /api/files handler
├── tsconfig.json                # TypeScript compiler configuration
├── vite.config.ts               # Vite + Tailwind v4 configuration and asset copy hook
├── uploads/                     # Uploaded student PDF and image files (runtime directory)
└── src/
    ├── App.tsx                  # Client-side router across all 24 Studora views
    ├── index.css                # Tailwind v4 imports, custom dark variant, and typography tokens
    ├── main.tsx                 # React 19 mount entry
    ├── assets/images/           # Local editorial photography and sample note assets
    ├── components/
    │   ├── AppShell.tsx         # Public header, footer, collapsible workspace sidebar, and toasts
    │   └── Common.tsx           # Image fallback, metadata line, skeletons, report & share modals
    ├── context/
    │   └── AppContext.tsx       # Auth state, theme toggle, navigation, notifications, and API client
    ├── db/
    │   ├── drizzle.config.ts    # Drizzle Kit PostgreSQL migration configuration
    │   ├── index.ts             # Singleton pg.Pool + Drizzle ORM instance
    │   ├── schema.ts            # 28 PostgreSQL tables and Drizzle relations
    │   └── seed.ts              # Idempotent sample data seeder (isDemo-tagged)
    ├── lib/
    │   ├── auth.ts              # scrypt password hashing and HMAC session token signing/verification
    │   ├── firebase-admin.ts    # Firebase Admin Auth token verification
    │   └── firebase.ts          # Firebase Web Auth + GoogleAuthProvider initialization
    ├── middleware/
    │   └── auth.ts              # optionalAuth, requireAuth (with CSRF checks), and requireAdmin
    ├── pages/
    │   ├── AccountPages.tsx     # Profile, Bookmarks, Notifications, Messages, Settings
    │   ├── AdminAndLegalPages.tsx # Admin Console, Help & Support, Privacy Policy, Terms
    │   ├── AuthPages.tsx        # Sign Up and Sign In (Email/Password + Google)
    │   ├── CommunityPages.tsx   # Community Feed and Create Post
    │   ├── DashboardPage.tsx    # Personalized Student Dashboard
    │   ├── ExploreNotesPage.tsx # Notes discovery with board/class/subject/chapter filters
    │   ├── LandingPage.tsx      # Public landing page
    │   ├── NoteDetailPage.tsx   # PDF/image/rich-text viewer, comments, likes, bookmarks, sharing
    │   ├── StudyGroupsPages.tsx # Study Groups directory and group collaboration workspace
    │   ├── ToolsPages.tsx       # AI Study Assistant, Flashcards, MCQ Quizzes, Study Planner
    │   └── UploadNotePage.tsx   # Multipart PDF/image upload and rich-text note composer
    ├── server/
    │   ├── helpers.ts           # Public user sanitizer, XP/badge awards, rate limiter, cookie helpers
    │   └── routes/
    │       ├── authAndUsers.ts      # Auth, user directory, profiles, follow/block, dashboard
    │       ├── communityAndTools.ts # Feed, flashcards, quizzes, planner, messages, AI, admin APIs
    │       └── notesAndGroups.ts    # Notes CRUD, Multer uploads, reports, study groups
    ├── types/
    │   └── studora.ts           # Shared TypeScript domain interfaces
    └── utils/
        ├── studoraLogic.ts      # Pure domain logic (XP/badges, filtering, quiz grading, planner metrics)
        └── studoraLogic.test.ts # Unit test suite using node:test
```

---

## Usage Guide

1. **Create an Account or Sign In**:
   - Visit `/signup` to register with email/password or click **Continue with Google** on `/login` or `/signup`.
   - Select your board (`Kerala State`, `CBSE`, or `ICSE`), class (`Class 6`–`Class 12`), school, and preferred language.
2. **Explore & Share Notes**:
   - Browse `/explore` and filter by board, class, subject, chapter, or keyword.
   - Click any card to open `/notes/:id` for inline PDF/image/text preview, likes, bookmarks, comments, and public share links.
   - Open `/upload` to publish handwritten scans (`PDF`, `PNG`, `JPG`, `WEBP` up to 10 MB) or rich-text study sheets (`+30 XP`).
3. **Collaborate in Study Groups & Community Feed**:
   - Join public circles or enter a 6-character invite code at `/groups`.
   - Ask conceptual doubts or share resources at `/community` and mark helpful peer answers.
4. **Revise with the Study Suite**:
   - Use `/flashcards` for active-recall decks, `/quizzes` for timed MCQ practice tests, `/planner` for Pomodoro sessions, exam countdowns, and chapter progress, and `/ai` for bilingual English/Malayalam study help.
5. **Admin Access**:
   - Accounts with `role = 'admin'` (automatically assigned on registration/Google sign-in for `aquinanil79@gmail.com`) can manage reports, users, featured notes, subjects, and badges at `/admin`.

---

## API Documentation

All API routes are mounted under `/api`.

### Authentication & Security Model

- **Session Cookie (`studora_session`)**: Set as `HttpOnly` on `/api/auth/register` and `/api/auth/login` (7-day expiry). Cookie-authenticated mutations require either matching `Origin`/`Host` headers or `X-Requested-With: StudoraApp`.
- **Bearer Token**: Accepts `Authorization: Bearer st_<token>` (signed session token) or `Authorization: Bearer <firebase-id-token>` (verified via `firebase-admin`).
- **Rate Limiting**: Auth routes (`25 req/min`), write mutations (`45 req/min`), and AI assist (`20 req/min`) use sliding-window in-memory rate limits.

### Endpoints Overview

#### Auth, Users & Dashboard

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register with `email`, `password`, `fullName`, optional `username`, `school`, `classLevel`, `board`, `syllabus`, `preferredLanguage` |
| `POST` | `/api/auth/login` | Public | Sign in with `email` and `password`; sets `studora_session` cookie |
| `POST` | `/api/auth/google` | Required | Verify Firebase ID token via `Authorization: Bearer` and return/provision user |
| `POST` | `/api/auth/logout` | Public | Clear `studora_session` cookie |
| `GET` | `/api/auth/me` | Optional | Return current user profile plus `unreadNotifications` and `unreadMessages` counts |
| `PATCH` | `/api/users/me` | Required | Update profile fields, privacy flags (`isPublic`, `allowDirectMessages`), and notification preferences |
| `GET` | `/api/users` | Optional | List public student profiles (`?search=`) |
| `GET` | `/api/users/:id` | Optional | Get student profile, follower/following counts, and public notes |
| `POST` | `/api/users/:id/follow` | Required | Toggle follow status for a student |
| `POST` | `/api/users/:id/block` | Required | Toggle block status for a student |
| `GET` | `/api/dashboard` | Required | Fetch personalized dashboard summary (recent views, recommendations, bookmarks, groups, exams, goals, stats) |

#### Notes, Files, Reports & Study Groups

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/files/:filename` | Public | Serve uploaded file safely from `uploads/` (`?download=1` sets attachment disposition) |
| `GET` | `/api/notes` | Optional | Query notes (`?classLevel=&board=&subject=&chapter=&search=&sort=&page=&limit=`) + active subject catalog |
| `GET` | `/api/notes/:id` | Optional | Fetch note details, increment views, and return comments |
| `POST` | `/api/notes` | Required | Create note (`multipart/form-data` with optional `file` up to 10 MB, or JSON with `contentBody`) |
| `PATCH` | `/api/notes/:id` | Required | Edit own note (or admin) |
| `DELETE` | `/api/notes/:id` | Required | Delete own note (or admin) |
| `POST` | `/api/notes/:id/like` | Required | Toggle like on a note |
| `POST` | `/api/notes/:id/bookmark` | Required | Toggle bookmark on a note |
| `GET` | `/api/bookmarks` | Required | List current user's bookmarked notes |
| `POST` | `/api/notes/:id/download` | Optional | Increment download counter if `allowDownload` is enabled |
| `POST` | `/api/notes/:id/comments` | Required | Post a comment (`content`) on a note |
| `POST` | `/api/reports` | Required | Submit moderation report (`targetType`: `note \| post \| user \| message`, `targetId`, `reason`, `details`) |
| `GET` | `/api/groups` | Optional | List public and joined study groups with member counts |
| `POST` | `/api/groups` | Required | Create a study group (generates 6-character `inviteCode`) |
| `POST` | `/api/groups/join` | Required | Join a group by `groupId` (public) or `inviteCode` (private/public) |
| `GET` | `/api/groups/:id` | Optional | Fetch group workspace, members, and shared items |
| `POST` | `/api/groups/:id/items` | Required | Post a `discussion`, `announcement`, `session`, `note`, or `quiz` item to a joined group |

#### Community Feed, Study Tools, Messaging, AI & Admin

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts` | Optional | List community posts and nested replies (`?subject=&postType=&search=`) |
| `POST` | `/api/posts` | Required | Publish a `discussion`, `question`, or `resource` post |
| `POST` | `/api/posts/:id/like` | Required | Toggle like on a community post |
| `POST` | `/api/posts/:id/replies` | Required | Add a reply (`content`, optional `parentReplyId`) |
| `POST` | `/api/replies/:id/helpful` | Required | Toggle helpful answer status (post author or admin) |
| `GET` | `/api/flashcards` | Optional | List flashcard decks with cards |
| `POST` | `/api/flashcards` | Required | Create a flashcard deck and initial cards |
| `POST` | `/api/flashcards/:deckId/cards` | Required | Add a card (`front`, `back`, `hint`) to a deck |
| `POST` | `/api/flashcards/cards/:cardId/master` | Required | Increment mastery count for a flashcard |
| `GET` | `/api/quizzes` | Optional | List MCQ quizzes and user's past attempts |
| `POST` | `/api/quizzes` | Required | Create a timed MCQ quiz |
| `POST` | `/api/quizzes/:id/attempt` | Required | Submit `answers[]` index array for grading and XP reward |
| `GET` | `/api/planner` | Required | Fetch planner tasks, exam countdowns, study goals, subject progress, and metrics |
| `POST` | `/api/planner/tasks` | Required | Add a planner task (`title`, `subject`, `dueDate`, `priority`, `taskType`) |
| `PATCH` | `/api/planner/tasks/:id` | Required | Toggle task completion status |
| `DELETE` | `/api/planner/tasks/:id` | Required | Delete a planner task |
| `POST` | `/api/planner/exams` | Required | Add an exam countdown (`title`, `subject`, `examDate`, `syllabusScope`) |
| `DELETE` | `/api/planner/exams/:id` | Required | Remove an exam countdown |
| `PATCH` | `/api/planner/goals` | Required | Update `dailyTargetMinutes` or log `addMinutes` toward daily goal and streak |
| `POST` | `/api/planner/progress` | Required | Upsert chapter progress (`subject`, `chaptersTotal`, `chaptersRevised`, `confidenceScore`) |
| `GET` | `/api/notifications` | Required | List user's notifications |
| `POST` | `/api/notifications/read` | Required | Mark a single `notificationId` or all notifications as read |
| `GET` | `/api/messages` | Required | List DM conversation peers, eligible directory, and message history |
| `POST` | `/api/messages/:peerId` | Required | Send a direct message (`content`) if recipient permits DMs and neither party blocked |
| `POST` | `/api/ai/assist` | Required | Invoke Gemini Study Assistant (`mode`, `language`, `board`, `classLevel`, `subject`, `prompt`, `sourceText`, `noteId`) |
| `GET` | `/api/admin/overview` | Admin | Platform analytics, users, notes, posts, reports, logs, subjects, and badges |
| `PATCH` | `/api/admin/users/:id` | Admin | Suspend/restore student account or update role |
| `PATCH` | `/api/admin/reports/:id` | Admin | Resolve or dismiss report and optionally remove target content |
| `PATCH` | `/api/admin/notes/:id` | Admin | Feature/unfeature or remove/restore a note |
| `POST` | `/api/admin/subjects` | Admin | Add a subject/chapter entry to `subjects_catalog` |
| `DELETE` | `/api/admin/subjects/:id` | Admin | Remove a subject catalog entry |
| `POST` | `/api/admin/badges` | Admin | Add a badge definition to `badges_catalog` |

### Example Requests & Responses

**Filter Notes (`GET /api/notes`)**

```bash
curl "http://localhost:3000/api/notes?board=Kerala%20State&subject=Physics&sort=popular&limit=6"
```

```json
{
  "notes": [
    {
      "id": 1,
      "title": "Ray Optics & Optical Instruments — Complete Derivation & Lens Formula Sheet",
      "subject": "Physics",
      "classLevel": "Class 12",
      "board": "Kerala State",
      "chapter": "Chapter 9: Ray Optics and Optical Instruments",
      "likesCount": 48,
      "downloadsCount": 34,
      "isDemo": true
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1
}
```

**AI Study Assistant (`POST /api/ai/assist`)**

```bash
curl -X POST "http://localhost:3000/api/ai/assist" \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: StudoraApp" \
  -b cookies.txt \
  -d '{
    "mode": "explain",
    "language": "English",
    "board": "Kerala State",
    "classLevel": "Class 12",
    "subject": "Physics",
    "noteId": 1,
    "prompt": "Explain the thin lens sign convention simply."
  }'
```

```json
{
  "result": {
    "sourceStatus": "Grounded in attached note #1 plus general curriculum explanation.",
    "sourceBasedPoints": [
      "Focal length is positive for a convex lens and negative for a concave lens."
    ],
    "generalExplanation": "Measure all optical distances from the optical center along the principal axis...",
    "flashcards": [],
    "quizQuestions": []
  },
  "model": "gemini-4-hydrogen"
}
```

---

## Deployment

Studora runs as a unified Node.js + Express server (`server.ts`) that serves the built React SPA from `dist/` and handles `/api/*` endpoints and file uploads.

### Build & Run for Production

1. Provision a PostgreSQL database (such as Google Cloud SQL for PostgreSQL) and ensure network connectivity from your runtime environment.
2. Set all required environment variables (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SESSION_SECRET`, `APP_URL`, and optionally `GEMINI_API_KEY`) on your hosting provider (e.g., Google Cloud Run or any Node.js container host).
3. Push the Drizzle schema:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
4. Build the Vite frontend bundle and start the production server:
   ```bash
   npm run build
   NODE_ENV=production npm run start
   ```
5. **Uploaded Files Note**: Uploaded files in `uploads/` are stored on local disk by default via `multer`. If deploying to stateless containers (such as Cloud Run), mount persistent storage or adapt `notesAndGroups.ts` to object storage so user-uploaded PDFs/images persist across container restarts.

---

## Roadmap

### Completed
- [x] Full 28-table PostgreSQL schema with Drizzle ORM and idempotent sample seeding
- [x] Email/password authentication (`scrypt` + `HttpOnly` signed cookies) and Firebase Google Sign-In
- [x] 24-route React 19 SPA with light/dark themes and responsive collapsible workspace
- [x] Notes sharing with PDF/image upload (`10 MB` limit), rich-text editor, inline preview, comments, likes, bookmarks, and filtering
- [x] Public and invite-code-gated private Study Groups with announcements, sessions, and discussions
- [x] Community Q&A feed with helpful-answer marking, XP rewards, and achievement badges
- [x] Flashcards, timed MCQ quizzes, Pomodoro Study Planner, exam countdowns, and syllabus progress tracking
- [x] Optional English & Malayalam Gemini AI Study Assistant with source-grounded separation
- [x] Direct messaging, notifications, report/block workflows, and role-based Admin Console

### In Development
- [ ] Persistent object storage adapter for `uploads/` in stateless cloud environments
- [ ] Automated API integration test suite against PostgreSQL

### Planned
- [ ] Advanced search and pagination inside Study Group archives and Direct Messages
- [ ] CI/CD pipeline configuration (lint, unit tests, and build verification on pull requests)

---

## Contributing

Contributions focused on curriculum accuracy, accessibility, and test coverage are welcome:

1. Fork the repository and create a topic branch (`git checkout -b feat/your-feature`).
2. Install dependencies (`npm install`) and ensure `.env` and PostgreSQL are configured locally.
3. Verify code quality before opening a pull request:
   ```bash
   npm run lint
   npx tsx --test src/utils/studoraLogic.test.ts
   npm run build
   ```
4. Open a pull request describing the change, affected routes/APIs, and any database schema updates. Use GitHub Issues to report bugs with reproduction steps.

---

## License

No `LICENSE` file or `"license"` field in `package.json` is currently defined in this repository. Add an explicit open-source license file (such as `LICENSE`) before distributing or accepting external contributions under specific terms.

---

<div align="center">

**Studora** — *Learn Together. Share Knowledge. Grow Together.*

[Live Preview](https://v0-studycricle.vercel.app/)

</div>
