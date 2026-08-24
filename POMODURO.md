# Build a Full-Stack Developer Productivity Tracker with Next.js, TypeScript, Tailwind CSS, Jira, GitHub, Pomodoro Tracking, Date-Range Filtering, and JSON Export

Create a production-ready full-stack web application using **Next.js**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, and **Prisma**.

The application should function as a personal developer productivity tracker that connects to **Jira** and **GitHub**, pulls Jira tasks assigned to the authenticated user, allows the user to track time spent working on those tasks using a Pomodoro or manual timer, automatically associates GitHub commits with Jira tasks based on commit messages and branch names, tracks completed tasks, and allows users to filter their work history by date range.

The application should also provide a structured JSON representation of completed or worked-on tasks, including time spent, sessions, Jira metadata, and linked GitHub commits.

The primary product concept is:

**Jira tells the user what they need to work on.
The timer records how long they worked.
GitHub records what they changed.
The application combines all three into a searchable productivity history.**

---

## 1. Core Technology Stack

Use the following technologies:

* Next.js with App Router
* TypeScript
* Tailwind CSS
* PostgreSQL
* Prisma ORM
* TanStack Query
* Zustand
* React Hook Form
* Zod
* NextAuth/Auth.js or another secure authentication solution
* Jira Cloud REST API
* Jira OAuth 2.0 3LO authentication
* GitHub App integration
* GitHub REST API
* GitHub Webhooks
* Server Actions or Next.js Route Handlers where appropriate
* Lucide React for icons
* Recharts for analytics
* date-fns for dates
* Sonner for notifications

Use a modular, scalable architecture.

Avoid putting business logic directly inside UI components.

---

# 2. Main Application Goals

The application must allow a user to:

1. Sign in to the productivity application.
2. Connect their Jira Cloud account.
3. Fetch Jira tasks/issues assigned to them.
4. Store relevant Jira task information locally.
5. View assigned Jira tasks.
6. Filter Jira tasks.
7. Search tasks.
8. Start a Pomodoro or normal timer against a Jira task.
9. Pause and resume timers.
10. Complete timer sessions.
11. Track multiple work sessions against one Jira task.
12. Calculate total time spent on each task.
13. Mark tasks locally as finished if necessary.
14. Synchronize task status from Jira.
15. Connect GitHub.
16. Select which GitHub repositories the application should track.
17. Receive GitHub push events through webhooks.
18. Detect Jira issue keys inside Git commit messages.
19. Detect Jira issue keys inside branch names.
20. Automatically associate matching commits with Jira tasks.
21. Show commits associated with each task.
22. Search/filter tasks by Git commit message.
23. Filter tasks that have commits.
24. Filter tasks without commits.
25. Filter finished tasks.
26. Filter tasks by date ranges.
27. View productivity history.
28. Export task/activity data as JSON.
29. View JSON directly inside the application.
30. Generate date-range reports.
31. View productivity analytics.
32. See total time worked per task.
33. See total time worked during a selected date range.
34. See completed tasks during a selected date range.
35. See GitHub implementation activity for a selected date range.

---

# 3. Main User Workflow

The intended user journey should look like this:

```text
Sign In
   ↓
Connect Jira
   ↓
Fetch Assigned Jira Issues
   ↓
Select Jira Task
   ↓
Start Pomodoro / Work Timer
   ↓
Work on Task
   ↓
Commit Code
   ↓
GitHub Push
   ↓
GitHub Webhook
   ↓
Parse Jira Key from Commit Message / Branch
   ↓
Attach Commit to Matching Task
   ↓
Stop Timer
   ↓
Store Work Session
   ↓
Jira Task Becomes Done
   ↓
Synchronize Status
   ↓
Task Appears in Completed Work History
   ↓
View Time + Sessions + Commits
   ↓
Export JSON
```

---

# 4. Jira Integration

Implement Jira Cloud integration using OAuth 2.0 3LO.

The user must be able to click:

```text
Connect Jira
```

The application should redirect the user to Atlassian's authorization page.

After authorization:

* securely exchange the authorization code for tokens
* retrieve the Jira cloud/site identifier
* retrieve relevant profile information
* encrypt or securely store tokens
* never expose Jira access tokens to client-side JavaScript

Create a Jira connection model similar to:

```ts
interface JiraConnection {
  id: string;
  userId: string;

  cloudId: string;
  siteUrl?: string;

  accessToken: string;
  refreshToken?: string;

  expiresAt?: Date;

  connectedAt: Date;
  updatedAt: Date;
}
```

Sensitive credentials should be encrypted before database storage.

---

# 5. Fetch Jira Tasks Assigned to the User

Use Jira JQL.

The default query should resemble:

```text
assignee = currentUser()
ORDER BY updated DESC
```

The UI should allow users to optionally filter:

* active
* done
* in progress
* backlog
* project
* Jira status
* priority

Normalize returned Jira issues before storing them.

Use a local representation such as:

```ts
interface JiraTask {
  id: string;

  userId: string;

  jiraId: string;
  jiraKey: string;

  title: string;
  description?: string;

  projectKey: string;
  projectName?: string;

  status: string;
  statusCategory?: string;

  priority?: string;

  assigneeName?: string;
  assigneeAccountId?: string;

  jiraUrl?: string;

  jiraCreatedAt?: Date;
  jiraUpdatedAt?: Date;
  jiraResolvedAt?: Date;

  syncedAt: Date;

  firstWorkedAt?: Date;
  finishedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}
```

Jira should remain the source of truth for:

* title
* status
* Jira metadata
* Jira resolution state

The application should remain the source of truth for:

* timers
* work sessions
* calculated time
* GitHub associations
* local productivity history

---

# 6. Jira Synchronization

Provide a visible sync button:

```text
Sync Jira
```

Synchronizing should:

* fetch the latest assigned Jira tasks
* add new tasks
* update existing tasks
* update task status
* update Jira resolution timestamps
* detect tasks that moved to Done
* update local `finishedAt`

Do not delete historical tasks simply because they are no longer returned by the active Jira filter.

Maintain historical productivity data.

Eventually the system may support Jira webhooks, but manual/background synchronization is sufficient for the initial implementation.

---

# 7. Task Dashboard

Create a clean dashboard.

Sections should include:

### Today's Overview

Show:

* total focus time today
* number of Pomodoro sessions
* number of tasks worked on
* number of finished tasks
* number of commits detected

Example:

```text
Focus Time     Sessions     Tasks Worked     Commits
2h 35m         6            4                9
```

### Current Work

Display the currently selected task.

Example:

```text
ARMS-342

Implement project permissions

Status
In Progress

25:00

[ Start ]
[ Pause ]
[ Complete Session ]
```

### Assigned Jira Tasks

Display assigned tasks with:

* Jira key
* task title
* project
* Jira status
* priority
* tracked time
* number of sessions
* number of GitHub commits

Example:

```text
ARMS-342
Implement project permissions

In Progress

Time: 2h 15m
Sessions: 5
Commits: 7
```

---

# 8. Timer / Pomodoro System

Support:

* Pomodoro
* regular stopwatch/manual timer

Default Pomodoro values:

```text
Focus: 25 minutes
Short Break: 5 minutes
Long Break: 15 minutes
```

Allow configuration.

A user must select a Jira task before starting a work timer, unless an explicit "Unassigned Work" mode is added.

Create a model:

```ts
interface WorkSession {
  id: string;

  userId: string;
  taskId: string;

  type: "POMODORO" | "MANUAL";

  startedAt: Date;
  endedAt?: Date;

  durationSeconds?: number;

  status:
    | "RUNNING"
    | "PAUSED"
    | "COMPLETED"
    | "CANCELLED";

  note?: string;

  createdAt: Date;
  updatedAt: Date;
}
```

A task can contain unlimited work sessions.

---

# 9. Timer Reliability

Do not implement the timer by simply decrementing a number every second.

Persist timestamps.

Use Zustand for local timer state.

Example:

```ts
interface TimerState {
  taskId: string | null;

  mode: "pomodoro" | "manual";

  status: "idle" | "running" | "paused";

  startedAt: number | null;

  pausedAt: number | null;

  accumulatedPauseMs: number;

  plannedDurationSeconds?: number;
}
```

Calculate elapsed time from timestamps.

This must survive:

* tab changes
* browser throttling
* browser refresh
* temporary network failure
* laptop sleep

Persist active timer state using Zustand persistence.

Also synchronize important state with the backend.

---

# 10. Work Session Completion

When a timer session finishes, present a modal such as:

```text
Session Complete

ARMS-342
Implement project permissions

Duration
25 minutes

What did you work on?

[ Added project-level permission guards ]

[ Save Session ]
```

The note is optional.

Saving should:

* finalize session duration
* update task `firstWorkedAt` if necessary
* update productivity totals
* invalidate relevant TanStack Query caches

---

# 11. Total Time Calculation

Calculate task time from work sessions.

Never store only a manually updated total.

The authoritative total should be derived from completed sessions.

Example:

```ts
const totalSeconds = sessions.reduce(
  (total, session) =>
    total + (session.durationSeconds ?? 0),
  0,
);
```

Display human-readable durations:

```text
20m
1h 35m
6h 12m
```

---

# 12. GitHub Integration

Implement GitHub integration using a GitHub App.

Allow the user to:

```text
Connect GitHub
```

The user should then select repositories the application is allowed to track.

Store something like:

```ts
interface GitHubInstallation {
  id: string;

  userId: string;

  installationId: string;

  accountLogin?: string;

  connectedAt: Date;
}
```

Also store repositories:

```ts
interface GitHubRepository {
  id: string;

  userId: string;

  githubRepositoryId: string;

  installationId: string;

  owner: string;
  name: string;

  fullName: string;

  enabled: boolean;

  createdAt: Date;
}
```

---

# 13. GitHub Webhooks

Create:

```text
POST /api/webhooks/github
```

Support at minimum:

* push events

Later optionally support:

* pull_request
* pull_request_review
* create
* delete

Always verify the GitHub webhook signature before processing the payload.

Never process unverified GitHub webhook requests.

---

# 14. Git Commit Storage

Create a commit model:

```ts
interface GitCommit {
  id: string;

  userId: string;

  repositoryId: string;

  sha: string;

  shortSha: string;

  message: string;

  branch?: string;

  authorName?: string;
  authorEmail?: string;

  committedAt: Date;

  githubUrl?: string;

  createdAt: Date;
}
```

Ensure commit SHA uniqueness within a repository.

---

# 15. Jira-Key Detection

Automatically extract Jira keys from commit messages.

Use a regex similar to:

```ts
const JIRA_KEY_REGEX =
  /\b([A-Z][A-Z0-9]+-\d+)\b/g;
```

Examples that should work:

```text
ARMS-342 add project permissions

ARMS-342: add project permissions

feat(ARMS-342): add project permissions

fix(ORC-188): correct employee validation

[ARMS-342] update route guard

refactor(ARMS-342): clean permission hooks
```

Create a reusable function:

```ts
export function extractJiraKeys(
  value: string,
): string[] {
  return [
    ...new Set(
      [...value.matchAll(JIRA_KEY_REGEX)].map(
        ([, key]) => key,
      ),
    ),
  ];
}
```

Ensure duplicate keys are removed.

---

# 16. Branch Matching

If the commit message contains no Jira issue key, inspect the branch name.

Examples:

```text
feature/ARMS-342-project-permissions

bugfix/ORC-188-employee-validation

ARMS-342-permissions
```

Use the same Jira key parser against:

```text
commit message
branch
```

Prioritize matching:

```text
1. Jira key in commit message
2. Jira key in branch name
3. Jira key in PR title
4. Jira key in PR description
5. Manual association
```

---

# 17. Task-to-Commit Relationship

Create a many-to-many relation.

```ts
interface TaskCommit {
  id: string;

  taskId: string;
  commitId: string;

  matchType:
    | "COMMIT_MESSAGE"
    | "BRANCH"
    | "PULL_REQUEST"
    | "MANUAL";

  createdAt: Date;
}
```

When a GitHub webhook arrives:

```text
Receive Push
    ↓
Verify Webhook
    ↓
Store Commit
    ↓
Extract Jira Keys
    ↓
Find Matching Local Jira Tasks
    ↓
Create TaskCommit relations
```

Do not require the Jira task to be finished before associating commits.

Associate commits immediately.

---

# 18. GitHub Webhook Processing

Pseudo implementation:

```ts
for (const commit of payload.commits) {
  const storedCommit =
    await commitRepository.upsert(commit);

  const candidateValues = [
    commit.message,
    payload.ref,
  ];

  const jiraKeys = [
    ...new Set(
      candidateValues.flatMap(extractJiraKeys),
    ),
  ];

  for (const jiraKey of jiraKeys) {
    const task =
      await taskRepository.findByJiraKey(
        userId,
        jiraKey,
      );

    if (!task) continue;

    await taskCommitRepository.link({
      taskId: task.id,
      commitId: storedCommit.id,
      matchType:
        commit.message.includes(jiraKey)
          ? "COMMIT_MESSAGE"
          : "BRANCH",
    });
  }
}
```

Make webhook processing idempotent.

The same GitHub event must not create duplicate commits or relationships.

---

# 19. Commit Filtering

The task page must support filtering by commit-related information.

Examples:

```text
All Tasks
Has Commits
No Commits
Worked On
Completed
```

Provide a global search box.

Search across:

* Jira key
* Jira title
* Jira project
* commit SHA
* commit message
* repository name
* branch name

Example:

```text
Search:
permission
```

Could return:

```text
ARMS-342

Implement project permissions

Matched commit:
feat(ARMS-342): implement permission guard
```

---

# 20. Date Range Filtering

Date filtering is a major requirement.

Provide:

```text
Start Date
End Date
```

The interface should also provide presets:

```text
Today
Yesterday
This Week
Last Week
This Month
Last Month
Last 7 Days
Last 30 Days
Custom
```

Support several date-range interpretations:

```ts
type DateFilterMode =
  | "WORKED"
  | "COMPLETED"
  | "JIRA_CREATED"
  | "JIRA_UPDATED";
```

---

# 21. Worked Date Filtering

`WORKED` should be the default date filter.

A task matches a selected range if it contains at least one work session overlapping the range.

Example:

```text
Start:
2026-08-01

End:
2026-08-24

Mode:
Worked
```

Return all Jira tasks the user actually worked on during that period.

---

# 22. Completed Date Filtering

When:

```text
dateType = COMPLETED
```

filter by:

```text
finishedAt
```

or Jira resolution date if appropriate.

Example:

```text
Tasks completed between
1 August and 24 August
```

---

# 23. Jira Date Filtering

Also allow:

```text
JIRA_CREATED
JIRA_UPDATED
```

These correspond to:

```ts
jiraCreatedAt
jiraUpdatedAt
```

---

# 24. Date-Range Time Calculation

This is very important.

If a user selects:

```text
18 Aug 2026
to
24 Aug 2026
```

and the task has:

```text
Lifetime time:
8h 15m
```

but only:

```text
3h 45m
```

was worked during that range, the filtered result must display:

```text
3h 45m
```

Do not show the lifetime total as the selected-range total.

Calculate selected-range durations using sessions.

---

# 25. Session Range Overlap

Work sessions can theoretically cross date boundaries.

Use proper overlap logic.

A session overlaps the requested range when:

```text
session.startedAt <= rangeEnd
AND
session.endedAt >= rangeStart
```

Clamp overlapping sessions when calculating duration.

For example:

```text
Session
23:50 → 00:20

Selected range
Second day only

Count:
20 minutes
```

Handle these calculations on the server.

---

# 26. URL-Based Filters

Filters should be stored in URL search params.

Example:

```text
/tasks?
start=2026-08-01
&end=2026-08-24
&dateType=worked
&status=done
&project=ARMS
&commits=has_commits
&q=permission
```

This allows:

* bookmarking
* sharing
* refreshing without losing filters
* browser back/forward navigation

Use Next.js search params appropriately.

---

# 27. Task Details Page

Create:

```text
/tasks/[jiraKey]
```

Display:

### Header

```text
ARMS-342

Implement project permissions

Status
Done

Project
ARMS
```

### Summary

```text
Total Time
2h 15m

Sessions
5

Commits
7

First Worked
24 Aug 2026

Finished
25 Aug 2026
```

### Tabs

```text
Overview
Sessions
Commits
JSON
```

---

# 28. Sessions Tab

Display:

```text
24 Aug 2026

08:05 – 08:30
25 minutes

Added permission guard.

08:45 – 09:10
25 minutes

Implemented project permission form.
```

Provide:

* date
* start time
* end time
* duration
* note
* timer type

---

# 29. Commits Tab

Display:

```text
a813bd2

feat(ARMS-342): implement permission guards

operations-portal
main

24 Aug 2026 · 09:11
```

Provide links to GitHub when URLs are available.

---

# 30. JSON Tab

Generate a normalized JSON object representing the task.

Example:

```json
{
  "jira": {
    "id": "10482",
    "key": "ARMS-342",
    "title": "Implement project permissions",
    "project": "ARMS",
    "status": "Done",
    "priority": "High",
    "createdAt": "2026-08-20T09:00:00Z",
    "updatedAt": "2026-08-24T11:32:00Z",
    "resolvedAt": "2026-08-24T11:32:00Z"
  },
  "work": {
    "firstWorkedAt": "2026-08-24T08:05:00Z",
    "finishedAt": "2026-08-24T11:32:00Z",
    "totalSeconds": 8100,
    "totalMinutes": 135,
    "formattedDuration": "2h 15m",
    "sessionCount": 5
  },
  "sessions": [
    {
      "startedAt": "2026-08-24T08:05:00Z",
      "endedAt": "2026-08-24T08:30:00Z",
      "durationSeconds": 1500,
      "type": "POMODORO",
      "note": "Implemented permission guards"
    }
  ],
  "commits": [
    {
      "sha": "a813bd2",
      "message": "feat(ARMS-342): implement permission guards",
      "repository": "operations-portal",
      "branch": "feature/ARMS-342-permissions",
      "committedAt": "2026-08-24T09:11:21Z"
    }
  ]
}
```

Provide:

```text
Copy JSON

Download JSON
```

---

# 31. Date Range JSON Export

Create an endpoint:

```text
GET /api/activity
```

Accept:

```text
startDate
endDate
dateType
project
status
repository
query
```

Example:

```text
/api/activity?
startDate=2026-08-18
&endDate=2026-08-24
&dateType=worked
```

Example response:

```json
{
  "range": {
    "startDate": "2026-08-18",
    "endDate": "2026-08-24",
    "type": "worked"
  },
  "summary": {
    "totalTimeSeconds": 17100,
    "taskCount": 4,
    "completedTaskCount": 3,
    "sessionCount": 12,
    "commitCount": 15
  },
  "tasks": [
    {
      "jiraKey": "ARMS-342",
      "title": "Implement project permissions",
      "status": "Done",
      "timeSpentSeconds": 8100,
      "sessionCount": 5,
      "commitCount": 7
    }
  ]
}
```

---

# 32. History Page

Create:

```text
/history
```

The page should answer:

```text
What did I work on?
When did I work on it?
How long did I spend?
What commits did I create?
Which tasks did I finish?
```

Layout:

```text
Work History

[ Start Date ] → [ End Date ]

[ Worked ▼ ]

[ Project ▼ ]

[ Status ▼ ]

[ Repository ▼ ]

[ Commit Filter ▼ ]

[ Search... ]
```

Results:

```text
24 AUG 2026

ARMS-342
Implement project permissions

2h 15m

5 sessions
7 commits

Done

--------------------

ARMS-355
Fix staffing tracker filters

1h 45m

4 sessions
3 commits

Done
```

---

# 33. Analytics Page

Create:

```text
/analytics
```

Support date-range filters.

Display:

* total focus time
* Pomodoro count
* task count
* completed task count
* commit count
* average time per task
* average session length
* time by project
* commits by repository
* daily focus trend
* tasks completed per day
* most-worked Jira project

Charts may include:

```text
Focus Time by Day

Time by Jira Project

Commits by Repository

Completed Tasks by Day
```

Use Recharts.

---

# 34. Prisma Schema

Design an appropriate relational schema containing at least:

```text
User

JiraConnection

GitHubInstallation

GitHubRepository

Task

WorkSession

GitCommit

TaskCommit
```

Potential relationships:

```text
User
├── JiraConnection
├── GitHubInstallation
├── GitHubRepository
├── Task
├── WorkSession
└── GitCommit

Task
├── WorkSession[]
└── TaskCommit[]

GitCommit
└── TaskCommit[]
```

Enforce appropriate indexes.

Especially index:

```text
Task.userId
Task.jiraKey
Task.projectKey
Task.status
Task.finishedAt

WorkSession.taskId
WorkSession.startedAt
WorkSession.endedAt

GitCommit.repositoryId
GitCommit.sha
GitCommit.committedAt

TaskCommit.taskId
TaskCommit.commitId
```

Use composite unique indexes where appropriate.

---

# 35. Service Layer

Create service modules.

For example:

```text
services/
├── jira/
│   ├── jira-auth.service.ts
│   ├── jira-client.service.ts
│   ├── jira-sync.service.ts
│   └── jira.mapper.ts
│
├── github/
│   ├── github-app.service.ts
│   ├── github-webhook.service.ts
│   ├── commit-matcher.service.ts
│   └── github.mapper.ts
│
├── timer/
│   └── work-session.service.ts
│
└── activity/
    ├── activity.service.ts
    └── duration.service.ts
```

Do not place Jira or GitHub logic inside React components.

---

# 36. Repository Layer

Where practical, create repositories:

```text
repositories/
├── task.repository.ts
├── work-session.repository.ts
├── commit.repository.ts
├── task-commit.repository.ts
├── jira-connection.repository.ts
└── github.repository.ts
```

Keep Prisma queries centralized when it improves maintainability.

---

# 37. API Routes

Suggested API structure:

```text
/api/auth/*

/api/jira/connect

/api/jira/callback

/api/jira/sync

/api/jira/tasks

/api/github/connect

/api/github/callback

/api/github/repositories

/api/webhooks/github

/api/tasks

/api/tasks/[jiraKey]

/api/tasks/[jiraKey]/sessions

/api/tasks/[jiraKey]/commits

/api/sessions/start

/api/sessions/[id]/pause

/api/sessions/[id]/resume

/api/sessions/[id]/complete

/api/activity

/api/analytics
```

---

# 38. TanStack Query

Create query keys such as:

```ts
export const queryKeys = {
  tasks: {
    all: ["tasks"] as const,

    list: (filters: TaskFilters) =>
      ["tasks", filters] as const,

    detail: (jiraKey: string) =>
      ["tasks", jiraKey] as const,
  },

  activity: {
    range: (filters: ActivityFilters) =>
      ["activity", filters] as const,
  },

  analytics: {
    range: (filters: AnalyticsFilters) =>
      ["analytics", filters] as const,
  },

  integrations: {
    jira: ["integrations", "jira"] as const,
    github: ["integrations", "github"] as const,
  },
};
```

Use appropriate cache invalidation after:

* session completion
* Jira sync
* webhook-related refresh
* manual commit association

---

# 39. Zustand Timer Store

Create a dedicated timer store.

The store should not contain fetched task data.

Keep timer UI state separate from server state.

Example responsibilities:

```text
selectedTaskId
timerStatus
timerMode
startedAt
pausedAt
plannedDuration
accumulatedPauseDuration
```

Use TanStack Query for server state.

Use Zustand for transient/persistent local timer state.

---

# 40. Error Handling

Implement strong error handling for:

* Jira authorization failures
* expired Jira tokens
* Jira API failures
* GitHub installation failures
* invalid GitHub webhook signatures
* duplicate webhook deliveries
* missing Jira tasks
* commit association failures
* timer synchronization issues
* offline mode
* database errors

Use user-friendly notifications.

Do not expose sensitive API responses directly in the UI.

---

# 41. Security

Follow production-level security practices.

Requirements:

* never expose Jira secrets client-side
* never expose GitHub private keys client-side
* validate GitHub webhook signatures
* encrypt provider tokens
* validate every input with Zod
* authenticate API routes
* ensure every database query is scoped by authenticated user
* prevent users from accessing another user's tasks
* protect against CSRF where appropriate
* sanitize external provider data
* use environment variables for secrets
* avoid logging access tokens

---

# 42. UI Design

The interface should feel like a modern developer productivity tool.

Use:

* clean typography
* spacious layout
* subtle borders
* rounded cards
* strong hierarchy
* responsive design
* light/dark mode support if practical

Suggested navigation:

```text
Dashboard

Tasks

History

Analytics

Integrations

Settings
```

---

# 43. Integrations Page

Create:

```text
/integrations
```

Cards:

```text
Jira

Connected
AmaliTech Jira

Last Sync:
2 minutes ago

[ Sync ]
[ Disconnect ]
```

and:

```text
GitHub

Connected
BenjaminNyankson

Repositories:
3 tracked

[ Manage Repositories ]
[ Disconnect ]
```

---

# 44. Settings

Create timer settings.

Allow:

```text
Pomodoro Duration
25 minutes

Short Break
5 minutes

Long Break
15 minutes

Long Break After
4 sessions

Auto-start Break
On / Off

Browser Notifications
On / Off
```

---

# 45. Repository Selection

Allow users to enable/disable GitHub repositories.

Example:

```text
Track repositories

☑ arms-resource-manager

☑ operations-portal

☑ design-system

☐ portfolio

☐ experiments
```

Only enabled repositories should affect productivity tracking.

---

# 46. Manual Commit Association

Even with automated Jira-key detection, support manual correction.

For an unmatched commit:

```text
Unmatched Commit

3ac74de

fix checkbox behaviour

Repository:
operations-portal

[ Assign to Task ]
```

The user can select:

```text
ARMS-342
Implement project permissions
```

Store:

```text
matchType = MANUAL
```

---

# 47. Unmatched Commits Page

Create an optional view:

```text
/commits/unmatched
```

Show commits that:

* belong to enabled repositories
* belong to the authenticated user
* do not match a local Jira issue

Provide manual association.

---

# 48. Commit Author Matching

Do not blindly assign every repository commit to the current user's productivity history.

Filter commits using GitHub user/account information where possible.

Allow the user to configure relevant Git author emails if necessary.

Example:

```text
Git identities

benjamin@example.com

benjamin.nyankson@company.com
```

Use this to avoid associating teammates' commits with the user's tasks.

---

# 49. Timezones

Handle dates carefully.

Store timestamps in UTC.

Convert to the user's configured timezone for display.

Date range filters should operate relative to the user's timezone.

Do not naïvely compare date strings without considering timezone boundaries.

---

# 50. Testing

Add tests for critical logic.

Unit tests:

```text
extractJiraKeys()

duration calculations

date-range overlap calculations

commit matching

task filtering

timer elapsed calculations
```

Integration tests:

```text
Jira sync

GitHub webhook verification

commit association

session completion

date-range activity endpoint
```

Test examples such as:

```text
feat(ARMS-342): update permissions
```

must match:

```text
ARMS-342
```

while:

```text
update permissions
```

should fall back to branch parsing.

---

# 51. Suggested Folder Structure

Use a scalable structure similar to:

```text
src/
├── app/
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── tasks/
│   │   │   └── [jiraKey]/
│   │   ├── history/
│   │   ├── analytics/
│   │   ├── integrations/
│   │   └── settings/
│   │
│   └── api/
│       ├── jira/
│       ├── github/
│       ├── tasks/
│       ├── sessions/
│       ├── activity/
│       ├── analytics/
│       └── webhooks/
│
├── components/
│   ├── ui/
│   ├── layout/
│   └── shared/
│
├── features/
│   ├── timer/
│   ├── tasks/
│   ├── integrations/
│   ├── activity/
│   └── analytics/
│
├── hooks/
│
├── lib/
│   ├── auth/
│   ├── db/
│   ├── encryption/
│   └── validation/
│
├── services/
│   ├── jira/
│   ├── github/
│   ├── timer/
│   └── activity/
│
├── repositories/
│
├── stores/
│   └── timer.store.ts
│
├── types/
│
├── utils/
│   ├── jira-key.ts
│   ├── duration.ts
│   └── dates.ts
│
└── prisma/
    └── schema.prisma
```

---

# 52. Implementation Order

Build the project incrementally.

## Phase 1 — Project Foundation

Implement:

* Next.js
* TypeScript
* Tailwind
* Prisma
* PostgreSQL
* authentication
* protected dashboard

## Phase 2 — Jira

Implement:

* Jira OAuth
* Jira connection
* assigned issue fetching
* Jira normalization
* Jira task persistence
* Jira sync
* task dashboard

## Phase 3 — Timer

Implement:

* task selection
* Pomodoro
* manual timer
* pause/resume
* persistent timer
* work sessions
* total duration

## Phase 4 — History

Implement:

* work history
* session view
* finished tasks
* date-range filtering
* query param filters

## Phase 5 — GitHub

Implement:

* GitHub App
* GitHub installation
* repository selection
* push webhook
* commit persistence

## Phase 6 — Automatic Matching

Implement:

* Jira key parser
* commit matching
* branch matching
* task-commit relation
* unmatched commits

## Phase 7 — JSON

Implement:

* task JSON view
* JSON copy
* JSON download
* activity API
* date-range JSON exports

## Phase 8 — Analytics

Implement:

* summary cards
* focus charts
* project breakdown
* repository breakdown
* daily trends

---

# 53. Important Product Rules

Follow these rules throughout implementation:

1. Jira is the source of assigned task metadata.
2. The local application is the source of work-session data.
3. GitHub is the source of commit data.
4. Never use Jira worklog time as the authoritative timer unless explicitly imported later.
5. Never require a task to be Done before attaching commits.
6. Attach commits as soon as matching evidence exists.
7. Use Jira issue keys as the primary matching mechanism.
8. Support manual correction when matching fails.
9. Date-range totals must reflect only the selected date range.
10. Persist timestamps instead of relying on decrementing counters.
11. Store raw timestamps in UTC.
12. Scope every query to the authenticated user.
13. Make all webhook processing idempotent.
14. Do not duplicate GitHub commits.
15. Do not duplicate Jira tasks.
16. Do not delete historical productivity records during Jira synchronization.

---

# 54. Desired End Result

The final product should allow the user to open the application and immediately see:

```text
Today's Work

2h 35m focused

4 tasks worked on

9 commits

3 tasks completed
```

Then they should be able to open:

```text
ARMS-342
```

and see:

```text
Implement project permissions

Done

Tracked Time
2h 15m

Sessions
5

Commits
7

First Worked
24 Aug 2026 · 08:05

Finished
24 Aug 2026 · 11:32
```

with commits such as:

```text
a813bd2
feat(ARMS-342): implement permission guards

ea783e1
fix(ARMS-342): correct permission checkbox behaviour
```

They should also be able to select:

```text
1 Aug 2026
to
24 Aug 2026
```

and immediately get:

```text
Total Time
42h 15m

Tasks Worked
27

Tasks Completed
19

Pomodoros
84

Commits
76
```

Finally, the application should be able to export that exact period as structured JSON.

The project should prioritize:

* clean architecture
* strong TypeScript typing
* production-quality security
* excellent developer experience
* maintainable integration services
* accurate time calculations
* reliable GitHub/Jira synchronization
* responsive, polished UI
* extensibility for future integrations such as Slack, Google Calendar, or AI-generated weekly reports.
