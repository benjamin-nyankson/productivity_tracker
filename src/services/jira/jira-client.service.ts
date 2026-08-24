import "server-only";

import type { JiraApiIssue, JiraSearchResponse } from "@/types/jira";

const API_BASE_URL = "https://api.atlassian.com/ex/jira";
const JQL_FIELDS = [
  "summary",
  "description",
  "status",
  "priority",
  "project",
  "assignee",
  "created",
  "updated",
  "resolutiondate",
].join(",");

const MAX_PAGES = 5;
const PAGE_SIZE = 50;

export class JiraApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "JiraApiError";
  }
}

async function jiraFetch<T>(
  accessToken: string,
  cloudId: string,
  path: string,
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}/${cloudId}${path}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new JiraApiError(
      `Jira request failed: ${path} (status ${response.status})`,
      response.status,
    );
  }

  return (await response.json()) as T;
}

export async function fetchAssignedIssues(
  accessToken: string,
  cloudId: string,
): Promise<JiraApiIssue[]> {
  const issues: JiraApiIssue[] = [];
  let nextPageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const params = new URLSearchParams({
      jql: "assignee = currentUser() ORDER BY updated DESC",
      fields: JQL_FIELDS,
      maxResults: String(PAGE_SIZE),
    });

    if (nextPageToken) {
      params.set("nextPageToken", nextPageToken);
    }

    const response = await jiraFetch<JiraSearchResponse>(
      accessToken,
      cloudId,
      `/rest/api/3/search/jql?${params.toString()}`,
    );

    issues.push(...response.issues);

    if (!response.nextPageToken) break;
    nextPageToken = response.nextPageToken;
  }

  return issues;
}
