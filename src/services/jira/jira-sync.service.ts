import "server-only";

import {
  getConnectionByUserId,
  getValidAccessToken,
} from "@/repositories/jira-connection.repository";
import { fetchAssignedIssues } from "@/services/jira/jira-client.service";
import { mapJiraIssueToTask } from "@/services/jira/jira.mapper";
import { upsertTaskFromJira } from "@/repositories/task.repository";

export type JiraSyncResult = {
  syncedAt: Date;
  taskCount: number;
};

export async function syncJiraTasks(userId: string): Promise<JiraSyncResult> {
  const connection = await getConnectionByUserId(userId);

  if (!connection) {
    throw new Error("Jira is not connected");
  }

  const { accessToken, cloudId } =
    await getValidAccessToken(userId);

  const issues = await fetchAssignedIssues(accessToken, cloudId);

  // Preserve historical records: only upsert, never delete tasks that
  // are no longer returned by the current filter.
  for (const issue of issues) {
    await upsertTaskFromJira({
      userId,
      task: mapJiraIssueToTask(issue, connection.siteUrl),
    });
  }

  return {
    syncedAt: new Date(),
    taskCount: issues.length,
  };
}
