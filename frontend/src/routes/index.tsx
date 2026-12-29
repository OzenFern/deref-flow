import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Link2, QrCode, Zap } from "lucide-react";
import { cn } from "cn";
import { SiteHeader } from "#/components/layout/site-header.tsx";
import { SiteFooter } from "#/components/layout/site-footer.tsx";
import { buttonVariants } from "#/components/ui/button.tsx";
import { Card, CardDescription, CardHeader, CardTitle } from "#/components/ui/card.tsx";

export const Route = createFileRoute("/")({ component: LandingPage });

const features = [
  {
    icon: Zap,
    title: "Instant redirects",
    description: "Every short link resolves in a single redirect; no tracking scripts, no delays.",
  },
  {
    icon: Link2,
    title: "Link management",
    description: "Edit destinations, disable links, or set an expiry date from your dashboard.",
  },
  {
    icon: QrCode,
    title: "QR codes",
    description: "Download a ready-to-print QR code for any short link you create.",
  },
];

function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader>
        <Link to="/about" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          About
        </Link>
      </SiteHeader>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-16 sm:py-24">
          <div className="grid justify-items-center gap-6 text-center">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Long URLs,
              <br />
              beautifully short.
            </h1>
            <p className="max-w-md text-muted-foreground">
              DerefFlow turns lengthy links into short, shareable URLs with link management, expiry
              controls, and QR codes built in.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/auth/register" className={cn(buttonVariants({ size: "lg" }))}>
                Get started
                <ArrowRight />
              </Link>
              <Link
                to="/auth/login"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
              >
                Log in
              </Link>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md rounded-xl border bg-card p-4">
            <div className="flex items-baseline gap-2 font-mono text-sm">
              <span className="font-medium text-link">dF3kQ9x</span>
              <span className="text-muted-foreground" aria-hidden="true">
                →
              </span>
              <span className="truncate text-muted-foreground">
                https://example.com/a/really/long/path?with=params
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title}>
                <CardHeader>
                  <feature.icon className="size-5 text-link" />
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
