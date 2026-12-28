import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ThemeToggle } from "#/components/theme-toggle.tsx";

export const Route = createFileRoute("/auth")({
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
