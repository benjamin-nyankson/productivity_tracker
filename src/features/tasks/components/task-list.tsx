import Link from "next/link";
import type { TaskDto } from "@/repositories/task.repository";

export function TaskList({ tasks }: { tasks: TaskDto[] }) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No tasks yet. Connect Jira and press Sync to import your assigned
          issues.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {tasks.map((task) => (
        <li key={task.id}>
          <Link
            href={`/tasks/${task.jiraKey}`}
            className="block rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {task.jiraKey} · {task.projectName ?? task.projectKey}
                </p>
                <p className="truncate font-medium">{task.title}</p>
              </div>
              <div className="flex items-center gap-2">
                {task.priority ? (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {task.priority}
                  </span>
                ) : null}
                <StatusBadge status={task.status} category={task.statusCategory} />
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function StatusBadge({
  status,
  category,
}: {
  status: string;
  category: string | null;
}) {
  const isDone =
    category === "done" ||
    category === "complete" ||
    status.toLowerCase() === "done";

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        isDone
          ? "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400"
          : category === "inprogress"
            ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
      }`}
    >
      {status}
    </span>
  );
}
