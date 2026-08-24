"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type TimerMode = "pomodoro" | "manual";
export type TimerStatus = "idle" | "running" | "paused";

export type TimerState = {
  taskId: string | null;
  jiraKey: string | null;
  taskTitle: string | null;

  mode: TimerMode;
  status: TimerStatus;

  /** Server-side session id for the active work session */
  sessionId: string | null;

  /** Epoch ms when the current run segment started (null while paused/idle) */
  runStartedAt: number | null;

  /** Accumulated paused time across all pause segments, ms */
  accumulatedPauseMs: number;

  /** For pomodoro mode: planned focus length in seconds */
  plannedDurationSeconds: number | null;
};

export type TimerActions = {
  selectTask: (task: { id: string; jiraKey: string; title: string } | null) => void;
  setMode: (mode: TimerMode) => void;
  start: (input: {
    sessionId: string;
    plannedDurationSeconds?: number;
  }) => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
};

const initialState: TimerState = {
  taskId: null,
  jiraKey: null,
  taskTitle: null,
  mode: "pomodoro",
  status: "idle",
  sessionId: null,
  runStartedAt: null,
  accumulatedPauseMs: 0,
  plannedDurationSeconds: null,
};

export const useTimerStore = create<TimerState & TimerActions>()(
  persist(
    (set) => ({
      ...initialState,

      selectTask: (task) =>
        set((state) =>
          state.status !== "idle"
            ? state
            : {
                ...state,
                taskId: task?.id ?? null,
                jiraKey: task?.jiraKey ?? null,
                taskTitle: task?.title ?? null,
              },
        ),

      setMode: (mode) =>
        set((state) => (state.status === "idle" ? { ...state, mode } : state)),

      start: ({ sessionId, plannedDurationSeconds }) =>
        set({
          status: "running",
          sessionId,
          runStartedAt: Date.now(),
          accumulatedPauseMs: 0,
          plannedDurationSeconds:
            plannedDurationSeconds ??
            (initialState.mode === "pomodoro" ? 25 * 60 : null),
        }),

      pause: () =>
        set((state) => {
          if (state.status !== "running" || state.runStartedAt === null) {
            return state;
          }
          return {
            ...state,
            status: "paused",
            runStartedAt: null,
            accumulatedPauseMs:
              state.accumulatedPauseMs + (Date.now() - state.runStartedAt),
          };
        }),

      resume: () =>
        set((state) =>
          state.status === "paused"
            ? { ...state, status: "running", runStartedAt: Date.now() }
            : state,
        ),

      reset: () => set({ ...initialState }),
    }),
    {
      name: "pomoduro-timer",
    },
  ),
);

/**
 * Elapsed work time in seconds, derived purely from timestamps.
 */
export function getElapsedSeconds(state: {
  runStartedAt: number | null;
  accumulatedPauseMs: number;
}): number {
  const liveRunMs =
    state.runStartedAt !== null ? Date.now() - state.runStartedAt : 0;

  return Math.max(0, Math.floor((liveRunMs + state.accumulatedPauseMs) / 1000));
}
