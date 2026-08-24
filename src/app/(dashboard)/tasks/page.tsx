import type { Metadata } from "next";
import { verifySession } from "@/lib/auth/dal";
import { getConnectionByUserId } from "@/repositories/jira-connection.repository";
import { listTasksByUserId } from "@/repositories/task.repository";
import { TaskList } from "@/features/tasks/components/task-list";

export const metadata: Metadata = {
  title: "Tasks",
};

export default async function TasksPage() {
  const user = await verifySession();

  const connection = await getConnectionByUserId(user.id);
  const tasks = await listTasksByUserId(user.id);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {connection
            ? `${tasks.length} assigned Jira task${tasks.length === 1 ? "" : "s"}`
            : "Connect Jira to see your assigned tasks."}
        </p>
      </div>

      <TaskList tasks={tasks} />
    </div>
  );
}
