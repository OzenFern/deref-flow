import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gauge, Link2, QrCode, ShieldCheck } from "lucide-react";
import { SiteHeader } from "#/components/layout/site-header.tsx";
import { SiteFooter } from "#/components/layout/site-footer.tsx";
import { buttonVariants } from "#/components/ui/button.tsx";
import { Card, CardDescription, CardHeader, CardTitle } from "#/components/ui/card.tsx";
import { cn } from "cn";

export const Route = createFileRoute("/about")({ component: AboutPage });

const stack = [
  {
    icon: Gauge,
    title: "Rust backend",
    description:
      "A lean Axum service with PostgreSQL. Short codes resolve with a single 307 redirect.",
  },
  {
    icon: Link2,
    title: "React frontend",
    description: "React, TypeScript, Vite, and TanStack Router/Query with Tailwind and shadcn/ui.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy first",
    description:
      "No tracking scripts or click analytics. Your links are yours — nothing is collected.",
  },
  {
    icon: QrCode,
    title: "QR codes",
    description: "Every short link gets a downloadable QR code for print and share.",
  },
];

function AboutPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-3xl gap-10 px-4 py-16">
          <div className="grid gap-4">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">About DerefFlow</h1>
            <div className="grid gap-3 text-muted-foreground">
              <p>
                DerefFlow is an open-source URL shortener. It turns long, unwieldy links into short
                codes that redirect instantly — with link management, optional expiry dates, and QR
                codes built in.
              </p>
              <p>
                It started as a capstone project to explore building a small, fast web service end
                to end: a Rust backend with PostgreSQL for storage and a React single-page app for
                the dashboard.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {stack.map((item) => (
              <Card key={item.title}>
                <CardHeader>
                  <item.icon className="size-5 text-link" />
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/auth/register" className={cn(buttonVariants({ size: "lg" }))}>
              Try it free
              <ArrowRight />
            </Link>
            <a
              href="https://github.com/OzenFern/deref-flow"
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              View on GitHub
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
