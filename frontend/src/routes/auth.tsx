import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { linksQuery } from "#/lib/links.ts";
import { ThemeToggle } from "#/components/layout/theme-toggle.tsx";

export const Route = createFileRoute("/auth")({
  beforeLoad: async ({ context }) => {
    const links = await context.queryClient
      .query({ ...linksQuery, retry: false })
      .catch(() => null);
    if (links !== null) throw redirect({ to: "/dashboard" });
  },
  component: () => (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between px-4">
        <Link to="/" className="text-lg font-semibold tracking-tight">
          DerefFlow
        </Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 pb-10">
        <Outlet />
      </main>
    </div>
  ),
});
