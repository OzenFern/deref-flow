import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { linksQuery } from "#/lib/links.ts";
import { ApiError } from "#/lib/api.ts";

export const Route = createFileRoute("/_authed")({
  beforeLoad: async ({ context }) => {
    try {
      await context.queryClient.query(linksQuery);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) throw redirect({ to: "/auth/login" });
      throw e;
    }
  },
  component: Outlet,
});
