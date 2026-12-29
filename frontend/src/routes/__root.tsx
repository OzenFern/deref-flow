import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { useSessionSync } from "#/lib/session.ts";
import { NotFound } from "#/components/layout/not-found.tsx";
import { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";
import "../styles/styles.css";
import { SessionErrorBanner } from "#/components/layout/error-banner.tsx";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootComponent,
  notFoundComponent: NotFound,
});

function RootComponent() {
  useSessionSync();
  return (
    <>
      <SessionErrorBanner />
      <Outlet />
      <ReactQueryDevtools />
      <TanStackDevtools
        config={{
          position: "bottom-right",
        }}
        plugins={[
          {
            name: "TanStack Router",
            render: <TanStackRouterDevtoolsPanel />,
          },
        ]}
      />
    </>
  );
}
