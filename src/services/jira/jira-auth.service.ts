import "server-only";

import { randomBytes } from "node:crypto";
import type {
  JiraAccessibleResource,
  JiraTokenResponse,
} from "@/types/jira";

const AUTH_BASE_URL = "https://auth.atlassian.com";
const TOKEN_URL = `${AUTH_BASE_URL}/oauth/token`;
const RESOURCES_URL =
  "https://api.atlassian.com/oauth/token/accessible-resources";

export const JIRA_OAUTH_SCOPES = [
  "read:jira-work",
  "write:jira-work",
  "read:jira-user",
  "offline_access",
].join(" ");

export function getJiraConfig() {
  const clientId = process.env.ATLASSIAN_CLIENT_ID;
  const clientSecret = process.env.ATLASSIAN_CLIENT_SECRET;
  const redirectUri = process.env.ATLASSIAN_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      "Atlassian OAuth is not configured. Set ATLASSIAN_CLIENT_ID, ATLASSIAN_CLIENT_SECRET, and ATLASSIAN_REDIRECT_URI.",
    );
  }

  return { clientId, clientSecret, redirectUri };
}

export function buildAuthorizationUrl(state: string): string {
  const { clientId, redirectUri } = getJiraConfig();

  const params = new URLSearchParams({
    audience: "api.atlassian.com",
    client_id: clientId,
    scope: JIRA_OAUTH_SCOPES,
    redirect_uri: redirectUri,
    response_type: "code",
    prompt: "consent",
    state,
  });

  return `${AUTH_BASE_URL}/authorize?${params.toString()}`;
}

export function generateOAuthState(): string {
  return randomBytes(16).toString("base64url");
}

async function exchangeTokens(body: Record<string, string>): Promise<JiraTokenResponse> {
  const { clientId, clientSecret } = getJiraConfig();

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...body,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to exchange Jira tokens (status ${response.status})`);
  }

  return (await response.json()) as JiraTokenResponse;
}

export function exchangeCodeForTokens(code: string): Promise<JiraTokenResponse> {
  const { redirectUri } = getJiraConfig();

  return exchangeTokens({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });
}

export function refreshAccessToken(refreshToken: string): Promise<JiraTokenResponse> {
  return exchangeTokens({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
}

export async function fetchAccessibleResources(
  accessToken: string,
): Promise<JiraAccessibleResource[]> {
  const response = await fetch(RESOURCES_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch accessible resources (status ${response.status})`,
    );
  }

  return (await response.json()) as JiraAccessibleResource[];
}
