"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  getElapsedSeconds,
  useTimerStore,
  type TimerMode,
} from "@/stores/timer.store";
import { formatDuration, formatTimerClock } from "@/utils/duration";

export type TimerTaskOption = {
  id: string;
  jiraKey: string;
  title: string;
};

const POMODORO_SECONDS = 25 * 60;
const TICK_MS = 250;

export function CurrentWorkPanel({ tasks }: { tasks: TimerTaskOption[] }) {
  const router = useRouter();

  const taskId = useTimerStore((state) => state.taskId);
  const jiraKey = useTimerStore((state) => state.jiraKey);
  const taskTitle = useTimerStore((state) => state.taskTitle);
  const status = useTimerStore((state) => state.status);
  const mode = useTimerStore((state) => state.mode);
  const sessionId = useTimerStore((state) => state.sessionId);

  const selectTask = useTimerStore((state) => state.selectTask);
  const setModeAction = useTimerStore((state) => state.setMode);
  const start = useTimerStore((state) => state.start);
  const pauseAction = useTimerStore((state) => state.pause);
  const resumeAction = useTimerStore((state) => state.resume);
  const resetAction = useTimerStore((state) => state.reset);

  const [now, setNow] = useState(() => Date.now());
  const [isBusy, setIsBusy] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  const plannedSeconds =
    useTimerStore((state) => state.plannedDurationSeconds) ??
    (mode === "pomodoro" ? POMODORO_SECONDS : null);

  useEffect(() => {
    if (status !== "running") return;

    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);

      if (
        !showCompleteModal &&
        sessionId &&
        mode === "pomodoro" &&
        plannedSeconds !== null &&
        getElapsedSeconds(useTimerStore.getState()) >= plannedSeconds
      ) {
        setShowCompleteModal(true);
      }
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [status, showCompleteModal, sessionId, mode, plannedSeconds]);

  const runStartedAt = useTimerStore((state) => state.runStartedAt);
  const accumulatedPauseMs = useTimerStore((state) => state.accumulatedPauseMs);

  const elapsedSeconds = useMemo(() => {
    void now;
    return getElapsedSeconds({ runStartedAt, accumulatedPauseMs });
  }, [runStartedAt, accumulatedPauseMs, now]);

  const remainingSeconds =
    mode === "pomodoro" && plannedSeconds !== null
      ? Math.max(0, plannedSeconds - elapsedSeconds)
      : elapsedSeconds;

  async function handleStart() {
    if (!taskId || !jiraKey || isBusy) return;
    setIsBusy(true);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jiraKey,
          type: mode === "pomodoro" ? "POMODORO" : "MANUAL",
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? "Could not start session");
      }

      const body = (await response.json()) as {
        session: { id: string };
      };

      start({
        sessionId: body.session.id,
        plannedDurationSeconds:
          mode === "pomodoro" ? POMODORO_SECONDS : undefined,
      });
      toast.success("Session started");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start");
    } finally {
      setIsBusy(false);
    }
  }

  async function syncStatus(action: "pause" | "resume") {
    if (!sessionId) return;
    const pausedMs = useTimerStore.getState().accumulatedPauseMs;
    return fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, pausedMs }),
    }).catch(() => undefined);
  }

  function handlePause() {
    pauseAction();
    void syncStatus("pause");
  }

  function handleResume() {
    resumeAction();
    void syncStatus("resume");
  }

  async function handleCancel() {
    if (!sessionId || isBusy) return;
    setIsBusy(true);

    try {
      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      resetAction();
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  const selectedTaskLabel = jiraKey
    ? `${jiraKey} — ${taskTitle}`
    : "Select a Jira task…";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {status === "idle" ? (
        <>
          <label htmlFor="task-select" className="text-sm font-medium">
            Current Work
          </label>
          <select
            id="task-select"
            value={taskId ?? ""}
            onChange={(event) => {
              const task = tasks.find((t) => t.id === event.target.value);
              selectTask(task ?? null);
            }}
            className="mt-2 w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-100"
          >
            <option value="">{selectedTaskLabel}</option>
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.jiraKey} — {task.title}
              </option>
            ))}
          </select>

          <div className="mt-4 flex items-center gap-2">
            <ModeButton
              active={mode === "pomodoro"}
              onClick={() => setModeAction("pomodoro" satisfies TimerMode)}
            >
              Pomodoro
            </ModeButton>
            <ModeButton
              active={mode === "manual"}
              onClick={() => setModeAction("manual" satisfies TimerMode)}
            >
              Manual
            </ModeButton>
          </div>

          <div className="mt-8 text-center">
            <p className="font-mono text-5xl font-semibold tabular-nums">
              {formatTimerClock(mode === "pomodoro" ? POMODORO_SECONDS : 0)}
            </p>
          </div>

          <button
            type="button"
            disabled={!taskId || isBusy}
            onClick={() => void handleStart()}
            className="mt-6 w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Start
          </button>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {status === "paused" ? "Paused" : "Working on"}
              </p>
              <Link
                href={`/tasks/${jiraKey}`}
                className="mt-1 block truncate font-mono text-sm text-zinc-600 hover:underline dark:text-zinc-300"
              >
                {jiraKey}
              </Link>
              <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                {taskTitle}
              </p>
            </div>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {mode}
            </span>
          </div>

          <div className="mt-8 text-center">
            <p className="font-mono text-5xl font-semibold tabular-nums">
              {formatTimerClock(
                mode === "pomodoro" && plannedSeconds !== null
                  ? remainingSeconds
                  : elapsedSeconds,
              )}
            </p>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Elapsed {formatDuration(elapsedSeconds)}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2">
            {status === "running" ? (
              <button
                type="button"
                onClick={handlePause}
                className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResume}
                className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                Resume
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCompleteModal(true)}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Complete Session
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleCancel()}
            disabled={isBusy}
            className="mt-2 w-full text-center text-sm text-zinc-500 underline underline-offset-4 hover:text-zinc-800 disabled:opacity-50 dark:hover:text-zinc-200"
          >
            Discard session
          </button>
        </>
      )}

      {showCompleteModal && sessionId ? (
        <CompletionModal
          jiraKey={jiraKey}
          taskTitle={taskTitle}
          durationSeconds={elapsedSeconds}
          onClose={() => setShowCompleteModal(false)}
          onComplete={() => {
            resetAction();
            setShowCompleteModal(false);
            toast.success("Session saved");
            router.refresh();
          }}
          sessionId={sessionId}
        />
      ) : null}
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
          : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      }`}
    >
      {children}
    </button>
  );
}

function CompletionModal({
  jiraKey,
  taskTitle,
  durationSeconds,
  sessionId,
  onClose,
  onComplete,
}: {
  jiraKey: string | null;
  taskTitle: string | null;
  durationSeconds: number;
  sessionId: string;
  onClose: () => void;
  onComplete: () => void;
}) {
  const [note, setNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setIsSaving(true);

    try {
      const pausedMs = useTimerStore.getState().accumulatedPauseMs;

      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete",
          pausedMs,
          note: note.trim() || undefined,
        }),
      });

      onComplete();
    } catch {
      toast.error("Failed to save session");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Session complete"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-lg font-semibold">Session Complete</h2>
        <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {jiraKey}
        </p>
        <p className="truncate text-sm">{taskTitle}</p>

        <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
          Duration
        </p>
        <p className="text-2xl font-semibold tabular-nums">
          {formatDuration(durationSeconds)}
        </p>

        <label htmlFor="session-note" className="mt-4 block text-sm font-medium">
          What did you work on?{" "}
          <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <textarea
          id="session-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          maxLength={2000}
          className="mt-1.5 w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-100"
        />

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Keep going
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSaving}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {isSaving ? "Saving…" : "Save Session"}
          </button>
        </div>
      </div>
    </div>
  );
}
