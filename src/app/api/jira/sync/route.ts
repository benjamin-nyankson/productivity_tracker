import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { syncJiraTasks } from "@/services/jira/jira-sync.service";
import {
  deleteConnection,
  getConnectionByUserId,
} from "@/repositories/jira-connection.repository";

export async function POST() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncJiraTasks(session.id);
    return NextResponse.json({
      syncedAt: result.syncedAt.toISOString(),
      taskCount: result.taskCount,
    });
  } catch (error) {
    console.error("Jira sync failed", error);

    const message =
      error instanceof Error ? error.message : "Jira sync failed";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const connection = await getConnectionByUserId(session.id);
    if (!connection) {
      return NextResponse.json({ error: "Not connected" }, { status: 404 });
    }

    // Historical tasks are intentionally retained after disconnect.
    await deleteConnection(session.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Jira disconnect failed", error);
    return NextResponse.json({ error: "Disconnect failed" }, { status: 500 });
  }
}
