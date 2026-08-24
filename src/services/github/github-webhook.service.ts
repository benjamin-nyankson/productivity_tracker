import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db/db";

const WEBHOOK_REPLAY_WINDOW_MS = 10 * 60 * 1000;

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!secret || !signatureHeader) return false;

  const expected = `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;

  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(signatureHeader, "utf8");

  if (expectedBuffer.length !== receivedBuffer.length) return false;

  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

const pushPayloadSchema = z.object({
  ref: z.string().nullable(),
  repository: z.object({
    id: z.number().int(),
    full_name: z.string(),
    html_url: z.string().url().optional(),
  }),
  installation: z
    .object({ id: z.number().int() })
    .nullish(),
  commits: z.array(
    z.object({
      id: z.string(),
      message: z.string(),
      timestamp: z.string(),
      url: z.string().url(),
      author: z
        .object({
          name: z.string().nullish(),
          email: z.string().nullish(),
        })
        .nullish(),
    }),
  ),
});

export type PushPayload = z.infer<typeof pushPayloadSchema>;

export function parsePushPayload(rawBody: string): PushPayload {
  const json: unknown = JSON.parse(rawBody);
  return pushPayloadSchema.parse(json);
}

/**
 * Persists push-event commits for an enabled tracked repository.
 * Idempotent: unique on (repositoryId, sha), so redelivered webhooks are no-ops.
 */
export async function storePushCommits(payload: PushPayload): Promise<number> {
  if (!payload.installation) return 0;

  const installation = await db.gitHubInstallation.findFirst({
    where: { installationId: payload.installation.id },
    include: { repositories: true },
  });

  if (!installation) return 0;

  const repository = installation.repositories.find(
    (repo) => repo.githubRepositoryId === payload.repository.id,
  );

  // Only enabled repositories affect productivity tracking.
  if (!repository || !repository.enabled) return 0;

  let storedCount = 0;

  for (const commit of payload.commits) {
    const committedAt = new Date(commit.timestamp);
    if (Number.isNaN(committedAt.getTime())) continue;

    const data = {
      userId: installation.userId,
      repositoryId: repository.id,
      sha: commit.id,
      shortSha: commit.id.slice(0, 7),
      message: commit.message,
      branch: payload.ref ?? null,
      authorName: commit.author?.name ?? null,
      authorEmail: commit.author?.email ?? null,
      committedAt,
      githubUrl: commit.url,
    };

    const existing = await db.gitCommit.findUnique({
      where: {
        repositoryId_sha: {
          repositoryId: repository.id,
          sha: commit.id,
        },
      },
      select: { id: true },
    });

    // Idempotent: redelivered webhooks never duplicate commits.
    if (existing) continue;

    await db.gitCommit.create({ data });
    storedCount += 1;
  }

  return storedCount;
}

export function isRecentDelivery(timestampHeader: string | null): boolean {
  if (!timestampHeader) return true;

  const deliveredAt = Number(timestampHeader) * 1000;
  if (Number.isNaN(deliveredAt)) return true;

  return Date.now() - deliveredAt < WEBHOOK_REPLAY_WINDOW_MS;
}
