import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/dal";
import {
  buildInstallationUrl,
  getGitHubAppConfig,
} from "@/services/github/github-app.service";
import { randomBytes } from "node:crypto";

const STATE_COOKIE_NAME = "github_app_state";

export async function GET() {
  const session = await getSession();
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";

  if (!session) {
    return NextResponse.redirect(new URL("/login", appUrl));
  }

  if (!getGitHubAppConfig()) {
    return NextResponse.redirect(
      new URL("/integrations?githubError=config", appUrl),
    );
  }

  const state = randomBytes(16).toString("base64url");
  const response = NextResponse.redirect(buildInstallationUrl());

  response.cookies.set(STATE_COOKIE_NAME, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return response;
}
