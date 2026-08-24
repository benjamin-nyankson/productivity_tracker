"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export type TrackedRepository = {
  githubRepositoryId: number;
  fullName: string;
  enabled: boolean;
};

export function RepositoryList({
  repositories,
}: {
  repositories: TrackedRepository[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function toggle(
    githubRepositoryId: number,
    enabled: boolean,
  ) {
    setError(null);

    try {
      const response = await fetch("/api/github/repositories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubRepositoryId, enabled }),
      });

      if (!response.ok) throw new Error();

      startTransition(() => router.refresh());
    } catch {
      setError("Could not update repository");
    }
  }

  if (repositories.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        No repositories found for this installation.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Track repositories
      </h3>
      {error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
      <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white shadow-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
        {repositories.map((repo) => (
          <li key={repo.githubRepositoryId}>
            <label className="flex cursor-pointer items-center gap-3 p-4">
              <input
                type="checkbox"
                checked={repo.enabled}
                disabled={isPending}
                onChange={(event) =>
                  void toggle(repo.githubRepositoryId, event.target.checked)
                }
                className="size-4 accent-zinc-900 dark:accent-zinc-100"
              />
              <span className="font-mono text-sm">{repo.fullName}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Only enabled repositories affect productivity tracking.
      </p>
    </div>
  );
}
