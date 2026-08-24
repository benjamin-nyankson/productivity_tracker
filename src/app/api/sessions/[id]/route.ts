import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { completeSession } from "@/services/timer/work-session.service";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/sessions/[id]">,
) {
  const authSession = await getSession();

  if (!authSession) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;

  try {
    const body = await request.json();
    const workSession = await completeSession(authSession.id, id, body);

    return NextResponse.json({
      session: {
        ...workSession,
        startedAt: workSession.startedAt.toISOString(),
        endedAt: workSession.endedAt?.toISOString() ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to update session", error);

    const message =
      error instanceof Error ? error.message : "Failed to update session";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
