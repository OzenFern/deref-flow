import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { routeTree } from "./routeTree.gen";
import { ApiError } from "./lib/api";

type AppRouter = ReturnType<typeof createTanStackRouter>;

let appRouter: AppRouter;

const onAuthError = (error: unknown) => {
  if (!(error instanceof ApiError) || error.status !== 401) return;
  if (!appRouter) return;
  const { pathname } = appRouter.state.location;
  if (pathname === "/" || pathname.startsWith("/auth")) return;
  queryClient.clear();
  void appRouter.navigate({ to: "/auth/login" });
};

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onAuthError }),
  mutationCache: new MutationCache({ onError: onAuthError }),
  defaultOptions: {
    queries: { staleTime: 30_000 },
  },
});

export function getRouter() {
  appRouter = createTanStackRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });
  return appRouter;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}
