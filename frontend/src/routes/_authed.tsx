import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { linksQuery } from "#/lib/links.ts";
import { ApiError } from "#/lib/api.ts";
import { SiteHeader } from "#/components/layout/site-header.tsx";
import { SiteFooter } from "#/components/layout/site-footer.tsx";

export const Route = createFileRoute("/_authed")({
  beforeLoad: async ({ context }) => {
    try {
      await context.queryClient.query(linksQuery);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) throw redirect({ to: "/auth/login" });
      throw e;
    }
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
