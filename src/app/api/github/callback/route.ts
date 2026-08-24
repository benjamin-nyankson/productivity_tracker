import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { saveInstallation } from "@/repositories/github.repository";

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

export async function GET(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.redirect(new URL("/login", APP_URL));
  }

  const searchParams = request.nextUrl.searchParams;
  const setupAction = searchParams.get("setup_action");
  const installationIdParam = searchParams.get("installation_id");

  if (setupAction === "request") {
    // User requested an install but must approve it on GitHub first.
    return NextResponse.redirect(
      new URL("/integrations?githubPending=1", APP_URL),
    );
  }

  // GitHub's setup flow does not echo state back, so we verify the user
  // arrived via our connect route by requiring its cookie.
  const hasStateCookie = Boolean(request.cookies.get("github_app_state"));

  const installationId = Number(installationIdParam);

  if (
    !hasStateCookie ||
    setupAction !== "install" ||
    !Number.isInteger(installationId) ||
    installationId <= 0
  ) {
    return NextResponse.redirect(
      new URL("/integrations?githubError=invalid_response", APP_URL),
    );
  }

  try {
    await saveInstallation({
      userId: session.id,
      installationId,
    });
  } catch (error) {
    console.error("GitHub installation failed", error);
    return NextResponse.redirect(
      new URL("/integrations?githubError=connection_failed", APP_URL),
    );
  }

  return NextResponse.redirect(new URL("/integrations?githubConnected=1", APP_URL));
}
