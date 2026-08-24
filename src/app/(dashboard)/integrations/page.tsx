import type { Metadata } from "next";
import { getSession } from "@/lib/auth/dal";
import { getConnectionByUserId } from "@/repositories/jira-connection.repository";
import {
  getInstallationForUser,
  isGitHubConfigured,
} from "@/repositories/github.repository";
import { JiraIntegrationCard } from "@/features/integrations/components/jira-integration-card";
import { GitHubIntegrationCard } from "@/features/integrations/components/github-integration-card";
import {
  RepositoryList,
  type TrackedRepository,
} from "@/features/integrations/components/repository-list";

export const metadata: Metadata = {
  title: "Integrations",
};

const JIRA_ERRORS: Record<string, string> = {
  config:
    "Jira is not configured on this server. Ask your administrator to set the Atlassian OAuth credentials.",
  state_mismatch:
    "The connection request could not be verified. Please try again.",
  invalid_response:
    "Atlassian returned an unexpected response. Please try again.",
  connection_failed: "Could not connect to Jira. Please try again.",
};

const GITHUB_ERRORS: Record<string, string> = {
  config:
    "GitHub is not configured on this server. Ask your administrator to set the GitHub App credentials.",
  invalid_response: "GitHub returned an unexpected response. Please try again.",
  connection_failed: "Could not connect GitHub. Please try again.",
};

export default async function IntegrationsPage({
  searchParams,
}: PageProps<"/integrations">) {
  const session = await getSession();
  const params = await searchParams;

  const jiraConnection = session
    ? await getConnectionByUserId(session.id)
    : null;

  const installation = session
    ? await getInstallationForUser(session.id)
    : null;

  const githubConfigured = isGitHubConfigured();

  const trackedRepositories: TrackedRepository[] =
    installation?.repositories.map((repo) => ({
      githubRepositoryId: repo.githubRepositoryId,
      fullName: repo.fullName,
      enabled: repo.enabled,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Integrations</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Connect Jira and GitHub to power your productivity tracking.
        </p>
      </div>

      {params.jiraConnected === "1" ? (
        <Notice tone="success">Jira connected successfully.</Notice>
      ) : null}
      {params.githubConnected === "1" ? (
        <Notice tone="success">GitHub connected successfully.</Notice>
      ) : null}
      {params.githubPending === "1" ? (
        <Notice tone="info">
          Your GitHub App installation is pending approval. Once approved,
          reconnect to finish setup.
        </Notice>
      ) : null}

      {typeof params.jiraError === "string" &&
      JIRA_ERRORS[params.jiraError] ? (
        <Notice tone="error">{JIRA_ERRORS[params.jiraError]}</Notice>
      ) : null}

      {typeof params.githubError === "string" &&
      GITHUB_ERRORS[params.githubError] ? (
        <Notice tone="error">
          {GITHUB_ERRORS[params.githubError] ?? "Something went wrong connecting GitHub."}
        </Notice>
      ) : null}

      {!githubConfigured && !installation ? (
        <Notice tone="info">
          GitHub integration requires server configuration (GITHUB_APP_ID,
          GITHUB_APP_SLUG, GITHUB_APP_PRIVATE_KEY_BASE64,
          GITHUB_WEBHOOK_SECRET).
        </Notice>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2">
        <JiraIntegrationCard
          connected={Boolean(jiraConnection)}
          siteName={jiraConnection?.siteUrl ?? null}
          lastSyncedAt={null}
        />

        <GitHubIntegrationCard
          connected={Boolean(installation)}
          accountLogin={installation?.accountLogin ?? null}
          trackedCount={
            trackedRepositories.filter((repo) => repo.enabled).length
          }
        />
      </section>

      {installation ? <RepositoryList repositories={trackedRepositories} /> : null}
    </div>
  );
}

function Notice({
  tone,
  children,
}: {
  tone: "success" | "error" | "info";
  children: React.ReactNode;
}) {
  const tones = {
    success:
      "border-green-300 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-400",
    error:
      "border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400",
    info: "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-400",
  } as const;

  return (
    <p role={tone === "error" ? "alert" : undefined} className={`rounded-md border px-3 py-2 text-sm ${tones[tone]}`}>
      {children}
    </p>
  );
}
