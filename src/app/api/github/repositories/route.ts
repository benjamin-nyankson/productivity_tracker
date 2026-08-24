import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import {
  deleteInstallation,
  getInstallationForUser,
  setRepositoryEnabled,
} from "@/repositories/github.repository";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const installation = await getInstallationForUser(session.id);

  return NextResponse.json({
    installation: installation
      ? {
          installationId: installation.installationId,
          accountLogin: installation.accountLogin,
          repositories: installation.repositories.map((repo) => ({
            githubRepositoryId: repo.githubRepositoryId,
            fullName: repo.fullName,
            enabled: repo.enabled,
          })),
        }
      : null,
  });
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    await setRepositoryEnabled(session.id, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to update repository", error);
    return NextResponse.json(
      { error: "Failed to update repository" },
      { status: 400 },
    );
  }
}

export async function DELETE() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Historical commits are intentionally retained after disconnect.
  await deleteInstallation(session.id);

  return NextResponse.json({ ok: true });
}
