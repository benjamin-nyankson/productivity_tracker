# Pomoduro ⏱️🐙🎯

> **A Full-Stack Developer Productivity Tracker** linking Jira tasks, Pomodoro & focus timers, and GitHub commits into a unified, searchable developer activity log.

---

## 💡 The Concept

- **Jira** tells you _what_ to work on.
- **The Timer** records _how long_ you worked.
- **GitHub** records _what_ you changed.
- **Pomoduro** combines all three into a searchable productivity history and exportable standup report.

---

## ✨ Features

- **🎯 Jira Cloud Integration (OAuth 2.0 3LO)**
  - Authenticate with Jira Cloud using 3-legged OAuth.
  - Automatically fetch assigned tasks, track issue keys, priorities, and sync status changes (e.g., in-progress, done).
  - Encrypted credential storage at rest for tokens.

- **⏱️ Resilient Focus & Pomodoro Timer**
  - Configurable Pomodoro intervals (Focus, Short Break, Long Break) or manual stopwatch mode.
  - Timestamp-based timer (via Zustand persistent state) that accurately survives page reloads, browser throttling, tab switches, and laptop sleep.
  - Work session logging with custom notes linked directly to active Jira tasks.

- **🐙 Automated GitHub Commit Linking**
  - Receives push events in real-time via authenticated GitHub Webhooks.
  - Automatically parses Jira issue keys (e.g., `feat(ARMS-342): add permissions` or branches like `feature/ARMS-342`) to link Git commits directly to corresponding Jira tasks.
  - Idempotent commit tracking with signature verification.

- **📊 Productivity Analytics & History**
  - Daily & weekly dashboards showing focus hours, sessions completed, tasks worked, and commit frequency.
  - Filter tasks and activity by date ranges, project, Jira status, or commit presence.

- **📦 JSON Export & Standup Reports**
  - Preview and export structured JSON representations of completed work, time spent, sessions, and linked commits—ideal for standups, sprint reviews, and timesheets.

---

## 🛠️ Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Server Components & Route Handlers)
- **Language:** TypeScript
- **UI & Styling:** Tailwind CSS v4, [Lucide React](https://lucide.dev/) Icons, [Sonner](https://sonner.emilkowal.ski/) Toasts
- **Database & ORM:** PostgreSQL & [Prisma ORM](https://www.prisma.io/)
- **State Management:** [Zustand](https://zustand.docs.pmnd.rs/) (with persistence for active timer state)
- **Authentication & Security:** JWT / Session auth (`jose`, `bcryptjs`), AES token encryption

---

## 📁 Project Structure

```text
pomoduro/
├── prisma/
│   └── schema.prisma            # Database schema (Users, Tasks, WorkSessions, Commits, Integrations)
├── src/
│   ├── app/
│   │   ├── (auth)/              # Login and signup routes
│   │   ├── (dashboard)/         # Protected dashboard views (Overview, Tasks, History, Analytics, Settings)
│   │   └── api/                 # API routes & webhooks (Jira OAuth, GitHub Webhooks, Sessions)
│   ├── components/              # Reusable UI components & layouts
│   ├── lib/
│   │   ├── auth/                # Session and credential handling
│   │   ├── db/                  # Prisma client instance
│   │   └── encryption/          # Token encryption & decryption utilities
│   └── services/                # Business logic layer (Jira, GitHub, Timers, Analytics)
├── POMODURO.md                  # Detailed product specification & requirements
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v20 or higher recommended)
- **PostgreSQL** database instance (local or hosted like Supabase/Neon)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/BenjaminNyankson/pomoduro.git
cd pomoduro
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

Key environment variables:

| Variable                  | Description                                             |
| :------------------------ | :------------------------------------------------------ |
| `DATABASE_URL`            | PostgreSQL connection string                            |
| `AUTH_SECRET`             | Session signing secret (`openssl rand -base64 32`)      |
| `ENCRYPTION_KEY`          | 32-byte Base64 key for encrypting provider tokens       |
| `APP_URL`                 | Base URL of the app (default: `http://localhost:3000`)  |
| `ATLASSIAN_CLIENT_ID`     | Atlassian OAuth 2.0 app client ID                       |
| `ATLASSIAN_CLIENT_SECRET` | Atlassian OAuth 2.0 app client secret                   |
| `ATLASSIAN_REDIRECT_URI`  | `http://localhost:3000/api/jira/callback`               |
| `GITHUB_WEBHOOK_SECRET`   | Secret configured in your GitHub App / Webhook settings |

### 3. Initialize Database

Run Prisma migrations to generate the database schema:

```bash
npm run db:migrate
```

### 4. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ⚙️ Integrations Setup

### Atlassian Jira Cloud (OAuth 2.0 3LO)

1. Go to the [Atlassian Developer Console](https://developer.atlassian.com/console/myapps/).
2. Create an **OAuth 2.0 (3LO)** app.
3. Set the Callback URL to `http://localhost:3000/api/jira/callback` (or your production URL).
4. Add the necessary Jira API scopes (`read:jira-work`, `read:jira-user`, `offline_access`).
5. Copy your Client ID and Client Secret into `.env`.

### GitHub App / Webhooks

1. In your GitHub organization or personal settings, create a **GitHub App** (or configure a repository Webhook).
2. Set the Webhook URL to `<YOUR_APP_URL>/api/webhooks/github`.
3. Set a Webhook Secret and add it to `GITHUB_WEBHOOK_SECRET` in `.env`.
4. Subscribe to the `Push` event.

---

## 📜 Available Scripts

- `npm run dev` - Starts the Next.js development server
- `npm run build` - Builds the application for production
- `npm run start` - Runs the production server
- `npm run lint` - Runs ESLint to check for code issues
- `npm run db:migrate` - Applies pending Prisma migrations in development
