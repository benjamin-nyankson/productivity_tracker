import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { verifySession } from "@/lib/auth/dal";
import { findTaskByJiraKey } from "@/repositories/task.repository";
import { listSessionsByTask } from "@/services/timer/work-session.service";
import { StatusBadge } from "@/features/tasks/components/task-list";
import { formatDuration } from "@/utils/duration";

type PageProps = {
  params: Promise<{ jiraKey: string }>;
};

export const metadata: Metadata = {
  title: "Task",
};

export default async function TaskDetailPage({ params }: PageProps) {
  const user = await verifySession();
  const { jiraKey } = await params;

  const task = await findTaskByJiraKey(user.id, decodeURIComponent(jiraKey));

  if (!task) {
    notFound();
  }

  const sessions = await listSessionsByTask(user.id, task.id);
  const totalSeconds = sessions.reduce(
    (total, session) => total + (session.durationSeconds ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-semibold tracking-tight">
            {task.jiraKey}
          </h1>
          <StatusBadge status={task.status} category={task.statusCategory} />
          {task.jiraUrl ? (
            <a
              href={task.jiraUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm underline underline-offset-4 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              View in Jira
            </a>
          ) : null}
        </div>
        <p className="text-lg">{task.title}</p>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {task.projectName ?? task.projectKey}
          {task.priority ? ` · ${task.priority}` : ""}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Time" value={formatDuration(totalSeconds)} />
        <StatCard label="Sessions" value={String(sessions.length)} />
        <StatCard
          label="First Worked"
          value={formatDate(task.firstWorkedAt)}
        />
        <StatCard label="Finished" value={formatDate(task.finishedAt)} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Sessions
        </h2>
        {sessions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            No work sessions recorded yet. Start a timer from the dashboard.
          </p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium">
                      {formatDateTime(session.startedAt)} –{" "}
                      {session.endedAt ? formatTime(session.endedAt) : "…"}
                    </p>
                    {session.note ? (
                      <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                        {session.note}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {session.type}
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatDuration(session.durationSeconds ?? 0)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href="/tasks"
        className="inline-block text-sm underline underline-offset-4 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
      >
        Back to tasks
      </Link>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function formatDate(date: Date | null): string {
  if (!date) return "—";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date: Date): string {
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}
