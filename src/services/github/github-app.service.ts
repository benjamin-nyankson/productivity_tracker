import "server-only";

import { createSign } from "node:crypto";
import { z } from "zod";

const GITHUB_API_BASE_URL = "https://api.github.com";

export class GitHubAppError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "GitHubAppError";
  }
}

export type GitHubAppConfig = {
  appId: string;
  slug: string;
  privateKey: string;
};

const configSchema = z.object({
  appId: z.string().min(1),
  slug: z.string().min(1),
  privateKeyBase64: z.string().min(1),
});

export function getGitHubAppConfig(): GitHubAppConfig | null {
  const parsed = configSchema.safeParse({
    appId: process.env.GITHUB_APP_ID,
    slug: process.env.GITHUB_APP_SLUG,
    privateKeyBase64: process.env.GITHUB_APP_PRIVATE_KEY_BASE64,
  });

  if (!parsed.success) return null;

  try {
    const privateKey = Buffer.from(
      parsed.data.privateKeyBase64,
      "base64",
    ).toString("utf8");

    if (!privateKey.includes("PRIVATE KEY")) return null;

    return {
      appId: parsed.data.appId,
      slug: parsed.data.slug,
      privateKey,
    };
  } catch {
    return null;
  }
}

/**
 * Signs an RS256 JWT for GitHub App authentication (max 10 minute lifetime).
 */
export function createAppJwt(config: GitHubAppConfig, now = Date.now()): string {
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iat: Math.floor(now / 1000) - 60,
    exp: Math.floor(now / 1000) + 540,
    iss: config.appId,
  };

  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");

  const signingInput = `${encode(header)}.${encode(payload)}`;

  const signature = createSign("RSA-SHA256")
    .update(signingInput)
    .sign(config.privateKey)
    .toString("base64url");

  return `${signingInput}.${signature}`;
}

export async function createInstallationToken(
  installationId: number,
): Promise<{ token: string; expiresAt: Date }> {
  const config = getGitHubAppConfig();

  if (!config) {
    throw new Error("GitHub App is not configured");
  }

  const response = await fetch(
    `${GITHUB_API_BASE_URL}/app/installations/${installationId}/access_tokens`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${createAppJwt(config)}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    },
  );

  if (!response.ok) {
    throw new GitHubAppError(
      `Failed to create installation token (status ${response.status})`,
      response.status,
    );
  }

  const body = (await response.json()) as { token: string; expires_at: string };

  return { token: body.token, expiresAt: new Date(body.expires_at) };
}

const repositorySchema = z.object({
  id: z.number().int(),
  name: z.string(),
  full_name: z.string(),
  owner: z.object({ login: z.string() }),
});

export async function fetchInstallationRepositories(installationId: number): Promise<
  Array<{ id: number; name: string; fullName: string; owner: string }>
> {
  const config = getGitHubAppConfig();

  if (!config) {
    throw new Error("GitHub App is not configured");
  }

  const { token } = await createInstallationToken(installationId);

  const repositories: Array<{
    id: number;
    name: string;
    fullName: string;
    owner: string;
  }> = [];

  let page = 1;

  for (;;) {
    const response = await fetch(
      `${GITHUB_API_BASE_URL}/installation/repositories?per_page=100&page=${page}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );

    if (!response.ok) {
      throw new GitHubAppError(
        `Failed to list installation repositories (status ${response.status})`,
        response.status,
      );
    }

    const body = (await response.json()) as { repositories: unknown[] };
    const parsed = z.array(repositorySchema).safeParse(body.repositories);

    if (!parsed.success) {
      throw new GitHubAppError("Unexpected repository payload", 500);
    }

    repositories.push(
      ...parsed.data.map((repo) => ({
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        owner: repo.owner.login,
      })),
    );

    if (parsed.data.length < 100) break;
    page += 1;
  }

  return repositories;
}

export function buildInstallationUrl(): string {
  const config = getGitHubAppConfig();

  if (!config) {
    throw new Error("GitHub App is not configured");
  }

  return `https://github.com/apps/${config.slug}/installations/new`;
}
