"use client";

import { useRouter } from "next/navigation";

export function GitHubIntegrationCard({
  connected,
  accountLogin,
  trackedCount,
}: {
  connected: boolean;
  accountLogin: string | null;
  trackedCount: number;
}) {
  const router = useRouter();

  return (
    <div className="flex items-start justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="space-y-1">
        <p className="font-medium">GitHub</p>
        {connected ? (
          <>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Connected{accountLogin ? ` · ${accountLogin}` : ""}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Repositories: {trackedCount} tracked
            </p>
          </>
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Track commits across your repositories.
          </p>
        )}
      </div>

      {connected ? (
        <button
          type="button"
          onClick={() => {
            void fetch("/api/github/repositories", {
              method: "DELETE",
            }).then(() => router.refresh());
          }}
          className="shrink-0 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Disconnect
        </button>
      ) : (
        <a
          href="/api/github/connect"
          className="shrink-0 rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Connect GitHub
        </a>
      )}
    </div>
  );
}
