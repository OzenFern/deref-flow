import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "#/components/layout/site-header.tsx";
import { SiteFooter } from "#/components/layout/site-footer.tsx";

export const Route = createFileRoute("/about")({ component: AboutPage });

const facts = [
  {
    title: "A Rust backend",
    line: "An Axum service over PostgreSQL. Each short code resolves with a single 307 redirect.",
  },
  {
    title: "A React frontend",
    line: "TypeScript, Vite, TanStack Router and Query, Tailwind, shadcn/ui on Base UI.",
  },
  {
    title: "No tracking",
    line: "No analytics scripts and no click counters. The redirect log is all there is.",
  },
  {
    title: "QR codes",
    line: "Every link gets a downloadable QR code, generated on demand in the browser.",
  },
];

function AboutPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="container py-16 sm:py-24">
          <div className="grid max-w-3xl gap-6">
            <h1>About DerefFlow</h1>
            <p className="lead text-muted-foreground">
              DerefFlow is an open-source URL shortener: seven-character codes, expiry dates,
              disable switches, and QR codes.
            </p>
            <p className="text-muted-foreground">
              It began as a capstone project: one Rust service and one React app, end to end. The
              backend owns the codes and the redirects; the frontend is a dashboard for the links
              you own.
            </p>
          </div>
        </section>

        <section className="container pb-20 sm:pb-24">
          <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
            <div>
              <h2>How it is built</h2>
            </div>
            <div className="border-t border-border">
              {facts.map((f) => (
                <div
                  key={f.title}
                  className="grid gap-1 border-b border-border py-6 sm:grid-cols-[10rem_1fr] sm:gap-8"
                >
                  <h3 className="text-base font-medium">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.line}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-paper-2">
          <div className="container flex flex-col items-start gap-6 py-14 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-display text-xl font-medium sm:text-2xl">Shorten your first link.</p>
            <Link to="/auth/register" className="key key--primary shrink-0">
              Get started
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
