import "server-only";

import { z } from "zod";
import { db } from "@/lib/db/db";
import { clampSessionSeconds, type DateRange } from "@/utils/dates";

export const dateTypeSchema = z.enum([
  "WORKED",
  "COMPLETED",
  "JIRA_CREATED",
  "JIRA_UPDATED",
]);

export type DateType = z.infer<typeof dateTypeSchema>;

export const activityFiltersSchema = z.object({
  range: z.custom<DateRange>(),
  dateType: dateTypeSchema.default("WORKED"),
  project: z.string().trim().max(50).optional(),
  status: z.string().trim().max(50).optional(),
  query: z.string().trim().max(200).optional(),
});

export type ActivityFilters = z.infer<typeof activityFiltersSchema>;

export type ActivityTask = {
  id: string;
  jiraKey: string;
  title: string;
  projectKey: string;
  projectName: string | null;
  status: string;
  statusCategory: string | null;
  priority: string | null;
  jiraUrl: string | null;
  finishedAt: Date | null;
  totalSeconds: number;
  rangeSeconds: number;
  rangeSessionCount: number;
};

export type ActivityResult = {
  tasks: ActivityTask[];
  summary: {
    totalTimeSeconds: number;
    taskCount: number;
    completedTaskCount: number;
    sessionCount: number;
  };
};

export async function getActivity(
  userId: string,
  input: ActivityFilters,
): Promise<ActivityResult> {
  const { range, dateType, project, status, query } = input;

  const tasks = await db.task.findMany({
    where: {
      userId,
      ...(project ? { projectKey: { equals: project, mode: "insensitive" } } : {}),
      ...(status ? { statusCategory: status } : {}),
    },
    include: {
      workSessions: {
        where: { status: "COMPLETED" },
        orderBy: { startedAt: "asc" },
        select: { startedAt: true, endedAt: true },
      },
    },
  });

  const normalizedQuery = query?.toLowerCase();

  const matched: ActivityTask[] = [];

  for (const task of tasks) {
    if (normalizedQuery) {
      const haystack =
        `${task.jiraKey} ${task.title} ${task.projectName ?? ""} ${task.projectKey}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) continue;
    }

    switch (dateType) {
      case "WORKED":
        // matches when at least one session overlaps the range
        break;
      case "COMPLETED":
        if (
          !task.finishedAt ||
          task.finishedAt < range.start ||
          task.finishedAt > range.end
        ) {
          continue;
        }
        break;
      case "JIRA_CREATED":
        if (
          !task.jiraCreatedAt ||
          task.jiraCreatedAt < range.start ||
          task.jiraCreatedAt > range.end
        ) {
          continue;
        }
        break;
      case "JIRA_UPDATED":
        if (
          !task.jiraUpdatedAt ||
          task.jiraUpdatedAt < range.start ||
          task.jiraUpdatedAt > range.end
        ) {
          continue;
        }
        break;
    }

    let rangeSeconds = 0;
    let rangeSessionCount = 0;

    for (const session of task.workSessions) {
      if (!session.endedAt) continue;

      if (session.startedAt > range.end || session.endedAt < range.start) {
        continue;
      }

      if (dateType === "WORKED") {
        rangeSessionCount += 1;
        rangeSeconds += clampSessionSeconds(
          session.startedAt,
          session.endedAt,
          range,
        );
      }
    }

    if (dateType === "WORKED" && rangeSessionCount === 0) continue;

    const totalSeconds = task.workSessions.reduce((total, session) => {
      if (!session.endedAt) return total;
      return (
        total +
        Math.max(
          0,
          Math.floor(
            (session.endedAt.getTime() - session.startedAt.getTime()) / 1000,
          ),
        )
      );
    }, 0);

    matched.push({
      id: task.id,
      jiraKey: task.jiraKey,
      title: task.title,
      projectKey: task.projectKey,
      projectName: task.projectName,
      status: task.status,
      statusCategory: task.statusCategory,
      priority: task.priority,
      jiraUrl: task.jiraUrl,
      finishedAt: task.finishedAt,
      totalSeconds,
      rangeSeconds,
      rangeSessionCount,
    });
  }

  matched.sort((a, b) => b.rangeSeconds - a.rangeSeconds);

  return {
    tasks: matched,
    summary: {
      totalTimeSeconds: matched.reduce((total, task) => total + task.rangeSeconds, 0),
      taskCount: matched.length,
      completedTaskCount: matched.filter(
        (task) => task.statusCategory === "done" || task.statusCategory === "complete",
      ).length,
      sessionCount: matched.reduce((total, task) => total + task.rangeSessionCount, 0),
    },
  };
}

export async function listProjectKeys(userId: string): Promise<string[]> {
  const records = await db.task.findMany({
    where: { userId },
    select: { projectKey: true },
    distinct: ["projectKey"],
    orderBy: { projectKey: "asc" },
  });

  return records.map((record) => record.projectKey);
}
