import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/dal";
import {
  buildAuthorizationUrl,
  generateOAuthState,
  getJiraConfig,
} from "@/services/jira/jira-auth.service";

const STATE_COOKIE_NAME = "jira_oauth_state";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.redirect(new URL("/login", process.env.APP_URL ?? "http://localhost:3000"));
  }

  try {
    getJiraConfig();
  } catch (error) {
    console.error("Jira OAuth configuration error", error);
    return NextResponse.redirect(
      new URL("/integrations?jiraError=config", process.env.APP_URL ?? "http://localhost:3000"),
    );
  }

  const state = generateOAuthState();
  const response = NextResponse.redirect(buildAuthorizationUrl(state));

  response.cookies.set(STATE_COOKIE_NAME, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return response;
}
