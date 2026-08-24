import "server-only";

import { z } from "zod";
import { db } from "@/lib/db/db";
import { findTaskByJiraKey } from "@/repositories/task.repository";

export type WorkSessionDto = {
  id: string;
  taskId: string;
  type: "POMODORO" | "MANUAL";
  status: "RUNNING" | "PAUSED" | "COMPLETED" | "CANCELLED";
  startedAt: Date;
  endedAt: Date | null;
  durationSeconds: number | null;
  note: string | null;
};

const startSchema = z.object({
  jiraKey: z.string().min(1),
  type: z.enum(["POMODORO", "MANUAL"]),
  plannedDurationSeconds: z.number().int().positive().max(24 * 3600).optional(),
});

const updateSchema = z.object({
  action: z.enum(["pause", "resume", "cancel", "complete"]),
  pausedMs: z.number().int().min(0).optional(),
  note: z.string().trim().max(2000).optional(),
});

export async function startSession(
  userId: string,
  input: unknown,
): Promise<WorkSessionDto> {
  const { jiraKey, type, plannedDurationSeconds } =
    startSchema.parse(input);

  const task = await findTaskByJiraKey(userId, jiraKey);

  if (!task) {
    throw new Error("Task not found");
  }

  // Close out any stale sessions left running (e.g. browser closed).
  const openSessions = await db.workSession.findMany({
    where: { userId, status: { in: ["RUNNING", "PAUSED"] } },
    select: { id: true },
  });

  if (openSessions.length > 0) {
    await db.workSession.updateMany({
      where: { id: { in: openSessions.map((session) => session.id) } },
      data: { status: "CANCELLED" },
    });
  }

  const session = await db.workSession.create({
    data: {
      userId,
      taskId: task.id,
      type,
      status: "RUNNING",
      startedAt: new Date(),
    },
    select: sessionSelect,
  });

  void plannedDurationSeconds; // planning is client-side only

  return mapSession(session);
}

const sessionSelect = {
  id: true,
  taskId: true,
  type: true,
  status: true,
  startedAt: true,
  endedAt: true,
  durationSeconds: true,
  note: true,
} as const;

type SessionRecord = {
  id: string;
  taskId: string;
  type: "POMODORO" | "MANUAL";
  status: "RUNNING" | "PAUSED" | "COMPLETED" | "CANCELLED";
  startedAt: Date;
  endedAt: Date | null;
  durationSeconds: number | null;
  note: string | null;
};

function mapSession(record: SessionRecord): WorkSessionDto {
  return {
    ...record,
  };
}

export async function completeSession(
  userId: string,
  sessionId: string,
  input: unknown,
): Promise<WorkSessionDto> {
  const { action, pausedMs, note } = updateSchema.parse(input);

  const session = await db.workSession.findFirst({
    where: { id: sessionId, userId },
    select: sessionSelect,
  });

  if (!session) {
    throw new Error("Session not found");
  }

  if (action === "pause") {
    const updated = await db.workSession.update({
      where: { id: sessionId },
      data: { status: "PAUSED", pausedMs: pausedMs ?? undefined },
      select: sessionSelect,
    });
    return mapSession(updated);
  }

  if (action === "resume") {
    const updated = await db.workSession.update({
      where: { id: sessionId },
      data: { status: "RUNNING" },
      select: sessionSelect,
    });
    return mapSession(updated);
  }

  if (action === "cancel") {
    const updated = await db.workSession.update({
      where: { id: sessionId },
      data: { status: "CANCELLED", endedAt: new Date() },
      select: sessionSelect,
    });
    return mapSession(updated);
  }

  // Complete: authoritative duration is wall-clock span minus reported pause.
  const now = new Date();
  const spanSeconds = Math.max(
    0,
    Math.floor((now.getTime() - session.startedAt.getTime()) / 1000),
  );
  const durationSeconds = Math.max(0, spanSeconds - Math.floor((pausedMs ?? 0) / 1000));

  const [updated] = await db.$transaction([
    db.workSession.update({
      where: { id: sessionId },
      data: {
        status: "COMPLETED",
        endedAt: now,
        durationSeconds,
        note: note ?? null,
      },
      select: sessionSelect,
    }),
    db.task.updateMany({
      where: { id: session.taskId, firstWorkedAt: null },
      data: { firstWorkedAt: session.startedAt },
    }),
  ]);

  return mapSession(updated);
}

export async function listSessionsByTask(
  userId: string,
  taskId: string,
): Promise<WorkSessionDto[]> {
  const records = await db.workSession.findMany({
    where: { userId, taskId, status: "COMPLETED" },
    orderBy: { startedAt: "desc" },
    select: sessionSelect,
  });

  return records.map(mapSession);
}

export async function getActiveSession(userId: string) {
  const record = await db.workSession.findFirst({
    where: { userId, status: { in: ["RUNNING", "PAUSED"] } },
    orderBy: { startedAt: "desc" },
    select: {
      ...sessionSelect,
      pausedMs: true,
      task: {
        select: { jiraKey: true, title: true },
      },
    },
  });

  return record;
}
