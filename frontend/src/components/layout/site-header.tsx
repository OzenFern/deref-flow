import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { linksQuery } from "#/lib/links.ts";
import { AccountMenu } from "#/components/account-menu.tsx";
import { ThemeToggle } from "#/components/layout/theme-toggle.tsx";
import { buttonVariants } from "#/components/ui/button.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";

export const SiteHeader = ({ children }: { children?: ReactNode }) => {
  const session = useQuery(linksQuery);

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            DerefFlow
          </Link>
          <nav className="flex items-center gap-1">
            {session.isSuccess && (
              <Link
                to="/dashboard"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
              >
                Dashboard
              </Link>
            )}
            {children}
          </nav>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {session.isPending ? (
            <Skeleton className="size-8" />
          ) : session.isSuccess ? (
            <AccountMenu />
          ) : (
            <>
              <Link
                to="/auth/login"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
              >
                Log in
              </Link>
              <Link to="/auth/register" className={cn(buttonVariants({ size: "sm" }))}>
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
