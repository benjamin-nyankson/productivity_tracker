import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import {
  startSession,
  type WorkSessionDto,
} from "@/services/timer/work-session.service";

export async function POST(request: NextRequest) {
  const authSession = await getSession();

  if (!authSession) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const workSession = await startSession(authSession.id, body);

    return NextResponse.json({ session: serializeSession(workSession) });
  } catch (error) {
    console.error("Failed to start session", error);

    const message =
      error instanceof Error ? error.message : "Failed to start session";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

function serializeSession(workSession: WorkSessionDto) {
  return {
    ...workSession,
    startedAt: workSession.startedAt.toISOString(),
    endedAt: workSession.endedAt?.toISOString() ?? null,
  };
}
