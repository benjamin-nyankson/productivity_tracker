import type { JiraApiIssue } from "@/types/jira";

export type TaskUpsertData = {
  jiraId: string;
  jiraKey: string;
  title: string;
  description: string | null;
  projectKey: string;
  projectName: string | null;
  status: string;
  statusCategory: string | null;
  priority: string | null;
  assigneeName: string | null;
  assigneeAccountId: string | null;
  jiraUrl: string | null;
  jiraCreatedAt: Date | null;
  jiraUpdatedAt: Date | null;
  jiraResolvedAt: Date | null;
};

function toAdfPlainText(adf: unknown): string | null {
  if (!adf || typeof adf !== "object") return null;

  const node = adf as {
    type?: string;
    text?: string;
    content?: unknown[];
  };

  if (node.type === "text" && typeof node.text === "string") {
    return node.text;
  }

  if (Array.isArray(node.content)) {
    return (
      node.content
        .map((child) => toAdfPlainText(child))
        .filter((text): text is string => text !== null)
        .join("\n") || null
    );
  }

  return null;
}

export function mapJiraIssueToTask(
  issue: JiraApiIssue,
  siteUrl: string | null,
): TaskUpsertData {
  const { fields } = issue;

  return {
    jiraId: issue.id,
    jiraKey: issue.key,
    title: fields.summary,
    description: toAdfPlainText(fields.description),
    projectKey: fields.project.key,
    projectName: fields.project.name ?? null,
    status: fields.status.name,
    statusCategory: fields.status.statusCategory?.key ?? null,
    priority: fields.priority?.name ?? null,
    assigneeName: fields.assignee?.displayName ?? null,
    assigneeAccountId: fields.assignee?.accountId ?? null,
    jiraUrl:
      siteUrl && siteUrl.length > 0
        ? `${siteUrl.replace(/\/$/, "")}/browse/${issue.key}`
        : null,
    jiraCreatedAt: parseDate(fields.created),
    jiraUpdatedAt: parseDate(fields.updated),
    jiraResolvedAt: parseDate(fields.resolutiondate),
  };
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
