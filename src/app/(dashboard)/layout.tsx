import { verifySession } from "@/lib/auth/dal";
import { logoutAction } from "@/features/auth/auth.actions";
import { SideNav } from "@/components/layout/side-nav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedShell>{children}</ProtectedShell>
  );
}

async function ProtectedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await verifySession();

  return (
    <div className="min-h-svh bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 lg:flex-row lg:p-8">
        <aside className="lg:w-56 lg:shrink-0">
          <div className="sticky top-8 space-y-6">
            <div>
              <span className="text-lg font-bold tracking-tight">Pomoduro</span>
            </div>
            <SideNav />
            <div className="space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
              <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                {user.name ?? user.email}
              </p>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="text-sm font-medium text-zinc-500 underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
