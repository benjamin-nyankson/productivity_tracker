"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Props = {
  connected: boolean;
  siteName: string | null;
  lastSyncedAt: string | null;
};

export function JiraIntegrationCard({
  connected,
  siteName,
  lastSyncedAt,
}: Props) {
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSync() {
    setIsSyncing(true);
    setError(null);

    try {
      const response = await fetch("/api/jira/sync", { method: "POST" });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? "Sync failed");
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <div className="flex items-start justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="space-y-1">
        <p className="font-medium">Jira</p>
        {connected ? (
          <>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Connected{siteName ? ` · ${siteName}` : ""}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Last sync:{" "}
              {lastSyncedAt
                ? new Date(lastSyncedAt).toLocaleString()
                : "never"}
            </p>
          </>
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Fetch assigned issues and sync task status.
          </p>
        )}
        {error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {connected ? (
          <>
            <button
              type="button"
              onClick={handleSync}
              disabled={isSyncing}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              {isSyncing ? "Syncing…" : "Sync"}
            </button>
            <button
              type="button"
              onClick={() => {
                void fetch("/api/jira/sync", { method: "DELETE" }).then(() =>
                  router.refresh(),
                );
              }}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Disconnect
            </button>
          </>
        ) : (
          <Link
            href="/api/jira/connect"
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Connect Jira
          </Link>
        )}
      </div>
    </div>
  );
}
