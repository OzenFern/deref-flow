import type { ReactNode } from "react";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useAuth } from "#/lib/session.ts";
import { AccountMenu } from "#/components/account-menu.tsx";
import { ThemeToggle } from "#/components/layout/theme-toggle.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";

const navLink =
  "text-sm text-muted-foreground transition-colors duration-[var(--dur-micro)] hover:text-foreground";

export const SiteHeader = ({ children }: { children?: ReactNode }) => {
  const { status } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="border-b border-border">
      <div className="container flex min-h-16 flex-wrap items-center gap-x-4 py-3">
        <Link
          to="/"
          className="font-display text-lg font-semibold tracking-display"
          aria-label="DerefFlow home"
        >
          DerefFlow
        </Link>
        <div className="order-1 ml-auto flex items-center gap-2 md:order-3">
          <button
            type="button"
            className="key min-h-12! w-12! px-0! md:hidden!"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
          <ThemeToggle />
          {status === "pending" ? (
            <Skeleton className="h-9 w-10 sm:w-20" />
          ) : status === "authenticated" ? (
            <AccountMenu />
          ) : null}
        </div>
        <nav
          className="order-2 basis-full md:order-2 md:ml-8 md:basis-auto md:flex-1"
          aria-label="Primary"
        >
          <ul
            id="site-menu"
            className={`w-full flex-col gap-1 pb-3 md:flex md:flex-1 md:flex-row md:items-center md:gap-2 md:pb-0 ${
              menuOpen ? "flex" : "hidden"
            }`}
          >
            {status === "authenticated" && (
              <li className="flex md:ml-auto">
                <Link
                  to="/dashboard"
                  className={`${navLink} flex min-h-11 items-center px-3 md:min-h-0 md:px-2`}
                  onClick={() => setMenuOpen(false)}
                >
                  Dashboard
                </Link>
              </li>
            )}
            {children && (
              <li
                className="flex min-h-11 items-center px-3 md:min-h-0 md:px-2"
                onClick={() => setMenuOpen(false)}
              >
                {children}
              </li>
            )}
            {status !== "pending" && status !== "authenticated" && (
              <>
                <li className="flex md:ml-auto">
                  <Link
                    to="/auth/login"
                    className={`${navLink} flex min-h-11 items-center px-3 md:min-h-0 md:px-2`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Log in
                  </Link>
                </li>
                <li className="flex">
                  <Link
                    to="/auth/register"
                    className="key key--primary min-h-11! w-full! justify-center! px-4! text-sm md:w-auto!"
                    onClick={() => setMenuOpen(false)}
                  >
                    Get started
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
};
