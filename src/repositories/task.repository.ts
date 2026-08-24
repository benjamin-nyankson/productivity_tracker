import "server-only";

import { z } from "zod";
import { db } from "@/lib/db/db";

export type TaskDto = {
  id: string;
  jiraKey: string;
  title: string;
  projectKey: string;
  projectName: string | null;
  status: string;
  statusCategory: string | null;
  priority: string | null;
  jiraUrl: string | null;
  jiraUpdatedAt: Date | null;
  firstWorkedAt: Date | null;
  finishedAt: Date | null;
};

export const upsertTaskSchema = z.object({
  userId: z.string().min(1),
  task: z.object({
    jiraId: z.string().min(1),
    jiraKey: z.string().min(1),
    title: z.string().min(1),
    description: z.string().nullable(),
    projectKey: z.string().min(1),
    projectName: z.string().nullable(),
    status: z.string().min(1),
    statusCategory: z.string().nullable(),
    priority: z.string().nullable(),
    assigneeName: z.string().nullable(),
    assigneeAccountId: z.string().nullable(),
    jiraUrl: z.string().nullable(),
    jiraCreatedAt: z.date().nullable(),
    jiraUpdatedAt: z.date().nullable(),
    jiraResolvedAt: z.date().nullable(),
  }),
});

const DONE_CATEGORIES = new Set(["done", "complete"]);

export async function upsertTaskFromJira(
  input: unknown,
): Promise<void> {
  const { userId, task } = upsertTaskSchema.parse(input);

  const existing = await db.task.findUnique({
    where: { userId_jiraKey: { userId, jiraKey: task.jiraKey } },
    select: { id: true, finishedAt: true },
  });

  const becameDone =
    task.statusCategory !== null &&
    DONE_CATEGORIES.has(task.statusCategory.toLowerCase()) &&
    !existing?.finishedAt;

  await db.task.upsert({
    where: {
      userId_jiraKey: { userId, jiraKey: task.jiraKey },
    },
    create: {
      ...task,
      userId,
      syncedAt: new Date(),
      finishedAt: task.jiraResolvedAt,
    },
    update: {
      ...task,
      syncedAt: new Date(),
      finishedAt:
        becameDone || !existing
          ? (task.jiraResolvedAt ?? new Date())
          : undefined,
    },
  });
}

export async function listTasksByUserId(userId: string): Promise<TaskDto[]> {
  return db.task.findMany({
    where: { userId },
    orderBy: [{ finishedAt: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      jiraKey: true,
      title: true,
      projectKey: true,
      projectName: true,
      status: true,
      statusCategory: true,
      priority: true,
      jiraUrl: true,
      jiraUpdatedAt: true,
      firstWorkedAt: true,
      finishedAt: true,
    },
  });
}

export async function findTaskByJiraKey(
  userId: string,
  jiraKey: string,
) {
  return db.task.findUnique({
    where: { userId_jiraKey: { userId, jiraKey } },
  });
}
