import "server-only";

import { z } from "zod";
import { db } from "@/lib/db/db";
import {
  fetchInstallationRepositories,
  getGitHubAppConfig,
} from "@/services/github/github-app.service";

export async function getInstallationForUser(userId: string) {
  return db.gitHubInstallation.findFirst({
    where: { userId },
    include: { repositories: { orderBy: { fullName: "asc" } } },
  });
}

export async function saveInstallation(input: {
  userId: string;
  installationId: number;
  accountLogin?: string;
}) {
  const installation = await db.gitHubInstallation.upsert({
    where: {
      userId_installationId: {
        userId: input.userId,
        installationId: input.installationId,
      },
    },
    create: {
      userId: input.userId,
      installationId: input.installationId,
      accountLogin: input.accountLogin ?? null,
    },
    update: {
      accountLogin: input.accountLogin ?? undefined,
    },
  });

  // Refresh the cached repository list from GitHub.
  const repositories = await fetchInstallationRepositories(
    input.installationId,
  );

  for (const repo of repositories) {
    await db.gitHubRepository.upsert({
      where: {
        userId_githubRepositoryId: {
          userId: input.userId,
          githubRepositoryId: repo.id,
        },
      },
      create: {
        userId: input.userId,
        installationDbId: installation.id,
        githubRepositoryId: repo.id,
        owner: repo.owner,
        name: repo.name,
        fullName: repo.fullName,
      },
      update: {
        owner: repo.owner,
        name: repo.name,
        fullName: repo.fullName,
        installationDbId: installation.id,
      },
    });
  }

  return getInstallationForUser(input.userId);
}

export async function deleteInstallation(userId: string): Promise<void> {
  await db.gitHubInstallation.deleteMany({ where: { userId } });
}

const toggleSchema = z.object({
  githubRepositoryId: z.number().int(),
  enabled: z.boolean(),
});

export async function setRepositoryEnabled(userId: string, input: unknown) {
  const parsed = toggleSchema.parse(input);

  const repository = await db.gitHubRepository.findFirst({
    where: {
      userId,
      githubRepositoryId: parsed.githubRepositoryId,
    },
  });

  if (!repository) {
    throw new Error("Repository not found");
  }

  return db.gitHubRepository.update({
    where: { id: repository.id },
    data: { enabled: parsed.enabled },
  });
}

export function isGitHubConfigured(): boolean {
  return getGitHubAppConfig() !== null && Boolean(process.env.GITHUB_WEBHOOK_SECRET);
}
