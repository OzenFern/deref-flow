import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "#/lib/session.ts";
import { AccountMenu } from "#/components/account-menu.tsx";
import { ThemeToggle } from "#/components/layout/theme-toggle.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";

const navLink =
  "text-sm text-muted-foreground transition-colors duration-[var(--dur-micro)] hover:text-foreground";

export const SiteHeader = ({ children }: { children?: ReactNode }) => {
  const { status } = useAuth();

  return (
    <header className="border-b border-border">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="font-display text-lg font-semibold tracking-display"
            aria-label="DerefFlow home"
          >
            DerefFlow
          </Link>
          <nav className="flex items-center gap-5">
            {status === "authenticated" && (
              <Link to="/dashboard" className={navLink}>
                Dashboard
              </Link>
            )}
            {children}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {status === "pending" ? (
            <Skeleton className="h-9 w-20" />
          ) : status === "authenticated" ? (
            <AccountMenu />
          ) : (
            <>
              <Link to="/auth/login" className={navLink}>
                Log in
              </Link>
              <Link to="/auth/register" className="key key--primary min-h-9! px-4! text-sm">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
