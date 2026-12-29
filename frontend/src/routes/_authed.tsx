import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { sessionQuery } from "#/lib/session.ts";
import { SiteHeader } from "#/components/layout/site-header.tsx";
import { SiteFooter } from "#/components/layout/site-footer.tsx";

export const Route = createFileRoute("/_authed")({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.query(sessionQuery);
    if (!user) throw redirect({ to: "/auth/login" });
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader>
        <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground">
          About
        </Link>
      </SiteHeader>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
