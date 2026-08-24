import "server-only";

import { z } from "zod";
import { decryptToken, encryptToken } from "@/lib/encryption/encryption";
import { db } from "@/lib/db/db";
import {
  exchangeCodeForTokens,
  fetchAccessibleResources,
  refreshAccessToken,
} from "@/services/jira/jira-auth.service";

export type JiraConnectionDto = {
  id: string;
  cloudId: string;
  siteUrl: string | null;
  connectedAt: Date;
};

const upsertSchema = z.object({
  userId: z.string().min(1),
  cloudId: z.string().min(1),
  siteUrl: z.string().url().optional(),
  accessToken: z.string().min(1),
  refreshToken: z.string().optional(),
  expiresInMs: z.number().int().positive().optional(),
});

export async function createOrUpdateConnection(input: unknown): Promise<JiraConnectionDto> {
  const parsed = upsertSchema.parse(input);
  const now = Date.now();

  const connection = await db.jiraConnection.upsert({
    where: { userId: parsed.userId },
    create: {
      userId: parsed.userId,
      cloudId: parsed.cloudId,
      siteUrl: parsed.siteUrl ?? null,
      accessToken: encryptToken(parsed.accessToken),
      refreshToken: parsed.refreshToken
        ? encryptToken(parsed.refreshToken)
        : null,
      expiresAt: parsed.expiresInMs
        ? new Date(now + parsed.expiresInMs)
        : null,
    },
    update: {
      cloudId: parsed.cloudId,
      siteUrl: parsed.siteUrl ?? null,
      accessToken: encryptToken(parsed.accessToken),
      refreshToken: parsed.refreshToken
        ? encryptToken(parsed.refreshToken)
        : undefined,
      expiresAt: parsed.expiresInMs
        ? new Date(now + parsed.expiresInMs)
        : undefined,
    },
    select: {
      id: true,
      cloudId: true,
      siteUrl: true,
      connectedAt: true,
    },
  });

  return connection;
}

export async function getConnectionByUserId(userId: string) {
  return db.jiraConnection.findUnique({ where: { userId } });
}

export async function deleteConnection(userId: string): Promise<void> {
  await db.jiraConnection.deleteMany({ where: { userId } });
}

/**
 * Returns a valid access token for API calls, transparently refreshing
 * and persisting a new one when the current token is expired.
 */
export async function getValidAccessToken(userId: string): Promise<{
  accessToken: string;
  cloudId: string;
}> {
  const connection = await getConnectionByUserId(userId);

  if (!connection) {
    throw new Error("Jira is not connected");
  }

  const isExpired =
    !connection.expiresAt ||
    connection.expiresAt.getTime() - Date.now() < 60_000;

  if (!isExpired) {
    return {
      accessToken: decryptToken(connection.accessToken),
      cloudId: connection.cloudId,
    };
  }

  if (!connection.refreshToken) {
    throw new Error("Jira session expired. Please reconnect Jira.");
  }

  const refreshed = await refreshAccessToken(
    decryptToken(connection.refreshToken),
  );

  await db.jiraConnection.update({
    where: { id: connection.id },
    data: {
      accessToken: encryptToken(refreshed.access_token),
      refreshToken: refreshed.refresh_token
        ? encryptToken(refreshed.refresh_token)
        : undefined,
      expiresAt: new Date(Date.now() + refreshed.expires_in * 1000),
    },
  });

  return {
    accessToken: refreshed.access_token,
    cloudId: connection.cloudId,
  };
}

export async function establishConnectionFromCode(
  userId: string,
  code: string,
): Promise<JiraConnectionDto> {
  const tokens = await exchangeCodeForTokens(code);
  const resources = await fetchAccessibleResources(tokens.access_token);

  if (resources.length === 0) {
    throw new Error("No accessible Jira sites found for this account");
  }

  const primary = resources[0];

  return createOrUpdateConnection({
    userId,
    cloudId: primary.id,
    siteUrl: primary.url,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresInMs: tokens.expires_in * 1000,
  });
}
