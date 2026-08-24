import type { Metadata } from "next";
import Link from "next/link";
import { verifySession } from "@/lib/auth/dal";
import { getConnectionByUserId } from "@/repositories/jira-connection.repository";
import { listTasksByUserId } from "@/repositories/task.repository";
import { StatusBadge, TaskList } from "@/features/tasks/components/task-list";
import { CurrentWorkPanel } from "@/features/timer/components/current-work";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const user = await verifySession();

  const connection = await getConnectionByUserId(user.id);
  const tasks = await listTasksByUserId(user.id);
  const inProgress = tasks.filter((task) => task.statusCategory === "inprogress");
  const recent = tasks.slice(0, 5);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Today&apos;s Work
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Welcome back{user.name ? `, ${user.name}` : ""}.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <OverviewCard label="Focus Time" value="—" />
        <OverviewCard label="Sessions" value="—" />
        <OverviewCard label="Tasks Worked" value="—" />
        <OverviewCard label="Commits" value="—" />
      </section>

      {!connection ? (
        <section className="rounded-xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
          <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">
            Connect Jira to start tracking your assigned tasks.
          </p>
          <Link
            href="/api/jira/connect"
            className="inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Connect Jira
          </Link>
        </section>
      ) : (
        <>
          <CurrentWorkPanel
            tasks={tasks.map((task) => ({
              id: task.id,
              jiraKey: task.jiraKey,
              title: task.title,
            }))}
          />

          {inProgress.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                In Progress
              </h2>
              <ul className="space-y-2">
                {inProgress.slice(0, 3).map((task) => (
                  <li key={task.id}>
                    <Link
                      href={`/tasks/${task.jiraKey}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          {task.jiraKey}
                        </p>
                        <p className="truncate font-medium">{task.title}</p>
                      </div>
                      <StatusBadge
                        status={task.status}
                        category={task.statusCategory}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Recent Tasks
              </h2>
              <Link
                href="/tasks"
                className="text-sm font-medium underline underline-offset-4"
              >
                View all
              </Link>
            </div>
            <TaskList tasks={recent} />
          </section>
        </>
      )}
    </div>
  );
}

function OverviewCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
