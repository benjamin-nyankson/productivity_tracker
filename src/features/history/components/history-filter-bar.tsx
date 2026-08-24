"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  resolveDatePreset,
  toDateInputValue,
  type DatePresetKey,
} from "@/utils/dates";

const PRESETS: { key: DatePresetKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "this_week", label: "This Week" },
  { key: "last_week", label: "Last Week" },
  { key: "this_month", label: "This Month" },
  { key: "last_month", label: "Last Month" },
  { key: "last_7_days", label: "Last 7 Days" },
  { key: "last_30_days", label: "Last 30 Days" },
];

const DATE_TYPES = [
  { value: "WORKED", label: "Worked" },
  { value: "COMPLETED", label: "Completed" },
  { value: "JIRA_CREATED", label: "Jira Created" },
  { value: "JIRA_UPDATED", label: "Jira Updated" },
] as const;

const STATUS_CATEGORIES = [
  { value: "", label: "All Statuses" },
  { value: "todo", label: "To Do" },
  { value: "inprogress", label: "In Progress" },
  { value: "done", label: "Done" },
];

export function HistoryFilterBar({
  projects,
}: {
  projects: string[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const presetParam = (searchParams.get("preset") ?? "last_30_days") as DatePresetKey;
  const isCustom = presetParam === "custom";

  const defaultRange = resolveDatePreset(presetParam);
  const [startValue, setStartValue] = useState(
    () => searchParams.get("start") ?? toDateInputValue(defaultRange.start),
  );
  const [endValue, setEndValue] = useState(
    () => searchParams.get("end") ?? toDateInputValue(defaultRange.end),
  );
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");

  // Adjust local inputs when the URL changes (back/forward navigation).
  // Setting state during render is the React-sanctioned alternative to an effect.
  const [prevSearchParams, setPrevSearchParams] = useState(searchParams);
  if (prevSearchParams !== searchParams) {
    setPrevSearchParams(searchParams);
    setStartValue(searchParams.get("start") ?? startValue);
    setEndValue(searchParams.get("end") ?? endValue);
    setQuery(searchParams.get("q") ?? "");
  }

  function updateParams(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    router.push(`/history?${params.toString()}`);
  }

  function applyPreset(preset: Exclude<DatePresetKey, never>) {
    const range = resolveDatePreset(preset);
    updateParams((params) => {
      params.set("preset", preset);
      params.set("start", toDateInputValue(range.start));
      params.set("end", toDateInputValue(range.end));
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => applyPreset(preset.key)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              presetParam === preset.key
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="space-y-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Start Date
          <input
            type="date"
            value={startValue}
            onChange={(event) => {
              setStartValue(event.target.value);
              updateParams((params) => {
                params.set("preset", "custom");
                params.set("start", event.target.value);
              });
            }}
            className="w-full rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          End Date
          <input
            type="date"
            value={endValue}
            onChange={(event) => {
              setEndValue(event.target.value);
              updateParams((params) => {
                params.set("preset", "custom");
                params.set("end", event.target.value);
              });
            }}
            className="w-full rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Filter By
          <select
            value={searchParams.get("dateType") ?? "WORKED"}
            onChange={(event) =>
              updateParams((params) => params.set("dateType", event.target.value))
            }
            className="w-full rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm dark:border-zinc-700"
          >
            {DATE_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Project
          <select
            value={searchParams.get("project") ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              updateParams((params) => {
                if (value) params.set("project", value);
                else params.delete("project");
              });
            }}
            className="w-full rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm dark:border-zinc-700"
          >
            <option value="">All Projects</option>
            {projects.map((project) => (
              <option key={project} value={project}>
                {project}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Status
          <select
            value={searchParams.get("status") ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              updateParams((params) => {
                if (value) params.set("status", value);
                else params.delete("status");
              });
            }}
            className="w-full rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm dark:border-zinc-700"
          >
            {STATUS_CATEGORIES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          updateParams((params) => {
            if (query.trim()) params.set("q", query.trim());
            else params.delete("q");
          });
        }}
      >
        <input
          type="search"
          placeholder="Search tasks…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-100 sm:max-w-md"
        />
      </form>

      {isCustom ? null : (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Showing a saved date range — pick dates above to use a custom range.
        </p>
      )}
    </div>
  );
}
