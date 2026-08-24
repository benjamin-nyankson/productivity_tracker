import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Pomodoro durations, breaks, and notification preferences will be
        configurable here.
      </p>
    </div>
  );
}
