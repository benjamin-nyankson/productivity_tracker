import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { verifySession } from "@/lib/auth/dal";
import {
  getActivity,
  listProjectKeys,
} from "@/services/activity/activity.service";
import { HistoryFilterBar } from "@/features/history/components/history-filter-bar";
import { StatusBadge } from "@/features/tasks/components/task-list";
import { formatDuration } from "@/utils/duration";
import {
  parseDateInput,
  resolveDatePreset,
  type DatePresetKey,
} from "@/utils/dates";
import { dateTypeSchema } from "@/services/activity/activity.service";

export const metadata: Metadata = {
  title: "History",
};

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(
  searchParams: SearchParams,
  key: string,
): string | undefined {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function HistoryPage({
  searchParams,
}: PageProps<"/history">) {
  const user = await verifySession();
  const params = await searchParams;

  const presetParam = firstParam(params, "preset") as DatePresetKey | undefined;
  const startParam = firstParam(params, "start");
  const endParam = firstParam(params, "end");

  const parsedStart = parseDateInput(startParam);
  const parsedEnd = parseDateInput(endParam);

  const fallback = resolveDatePreset(presetParam ?? "last_30_days");

  const startOfDay = (date: Date) => {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
  };
  const endOfDay = (date: Date) => {
    const result = new Date(date);
    result.setHours(23, 59, 59, 999);
    return result;
  };

  const range = {
    start: parsedStart ? startOfDay(parsedStart) : fallback.start,
    end: parsedEnd ? endOfDay(parsedEnd) : fallback.end,
  };

  const dateTypeResult = dateTypeSchema.safeParse(firstParam(params, "dateType"));

  const activity = await getActivity(user.id, {
    range,
    dateType: dateTypeResult.success ? dateTypeResult.data : "WORKED",
    project: firstParam(params, "project"),
    status: firstParam(params, "status"),
    query: firstParam(params, "q"),
  });

  const projects = await listProjectKeys(user.id);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Work History</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          What did you work on, when, and for how long.
        </p>
      </div>

      <Suspense>
        <HistoryFilterBar projects={projects} />
      </Suspense>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard label="Total Time" value={formatDuration(activity.summary.totalTimeSeconds)} />
        <SummaryCard label="Tasks" value={String(activity.summary.taskCount)} />
        <SummaryCard
          label="Completed"
          value={String(activity.summary.completedTaskCount)}
        />
        <SummaryCard label="Sessions" value={String(activity.summary.sessionCount)} />
      </section>

      <TaskResults tasks={activity.tasks} />
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function TaskResults({
  tasks,
}: {
  tasks: Awaited<ReturnType<typeof getActivity>>["tasks"];
}) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No activity found for the selected filters.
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {task.jiraKey} · {task.projectName ?? task.projectKey}
                </p>
                <p className="truncate font-medium">{task.title}</p>
              </div>
              <StatusBadge
                status={task.status}
                category={task.statusCategory}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="font-semibold tabular-nums">
                {formatDuration(task.rangeSeconds)}
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                {task.rangeSessionCount} session
                {task.rangeSessionCount === 1 ? "" : "s"}
              </span>
              {task.finishedAt ? (
                <span className="text-zinc-500 dark:text-zinc-400">
                  Finished{" "}
                  {task.finishedAt.toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              ) : null}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
