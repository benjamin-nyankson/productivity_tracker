import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analytics",
};

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Focus trends, project breakdowns, and commit activity charts will appear
        here.
      </p>
    </div>
  );
}
