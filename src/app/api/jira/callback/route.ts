import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/dal";
import { establishConnectionFromCode } from "@/repositories/jira-connection.repository";

const STATE_COOKIE_NAME = "jira_oauth_state";
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

const callbackSchema = z.object({
  code: z.string().min(1),
  state: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.redirect(new URL("/login", APP_URL));
  }

  const searchParams = Object.fromEntries(request.nextUrl.searchParams);
  const parsed = callbackSchema.safeParse(searchParams);

  if (!parsed.success) {
    return NextResponse.redirect(
      new URL("/integrations?jiraError=invalid_response", APP_URL),
    );
  }

  const expectedState = request.cookies.get(STATE_COOKIE_NAME)?.value;

  if (!expectedState || expectedState !== parsed.data.state) {
    return NextResponse.redirect(
      new URL("/integrations?jiraError=state_mismatch", APP_URL),
    );
  }

  try {
    await establishConnectionFromCode(session.id, parsed.data.code);
  } catch (error) {
    console.error("Jira connection failed", error);
    return NextResponse.redirect(
      new URL("/integrations?jiraError=connection_failed", APP_URL),
    );
  }

  const response = NextResponse.redirect(new URL("/integrations?jiraConnected=1", APP_URL));
  response.cookies.delete(STATE_COOKIE_NAME);

  return response;
}
