import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { AsciiField } from "#/components/ascii-field.tsx";
import { SiteHeader } from "#/components/layout/site-header.tsx";
import { SiteFooter } from "#/components/layout/site-footer.tsx";

export const Route = createFileRoute("/")({ component: LandingPage });

const capabilities = [
  {
    title: "Shorten",
    line: "Paste a URL, get a seven-character code that redirects in a single hop.",
  },
  {
    title: "Expire",
    line: "Set an end date on campaign links and they stop resolving on their own.",
  },
  {
    title: "Disable",
    line: "Kill a link the moment it leaks, without deleting the record.",
  },
  {
    title: "Share",
    line: "Download a QR code for print, slides, or the side of a van.",
  },
];

const sampleLinks = [
  { code: "PfpAJGS", url: "https://example.com/docs/getting-started", status: "active" },
  { code: "kQ2mXvT", url: "https://example.com/blog/v2-release", status: "active" },
  { code: "dF3kQ9x", url: "https://example.com/pricing", status: "disabled" },
];

function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader>
        <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground">
          About
        </Link>
      </SiteHeader>

      <main className="flex-1">
        {/* Hero — Stage posture: text left, the product's traffic field right */}
        <section className="border-b border-border">
          <div className="container grid gap-10 py-16 sm:py-20 lg:grid-cols-[5fr_7fr] lg:gap-16 lg:py-24">
            <div className="flex flex-col justify-center gap-6">
              <h1>Long URLs, resolved in one hop.</h1>
              <p className="lead text-muted-foreground">
                Short links, expiry controls, and a QR code for every one.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/auth/register" className="key key--primary">
                  Create a link
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link to="/about" className="key">
                  About
                </Link>
              </div>
            </div>

            <div className="relative min-h-105 overflow-hidden rounded-card border border-rule lg:min-h-140">
              <AsciiField className="absolute inset-0" />
              <div className="absolute inset-x-0 bottom-0 border-t border-rule bg-paper p-5">
                <div className="mono grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-baseline gap-x-2 text-sm sm:gap-x-3">
                  <span className="font-medium text-link">/{sampleLinks[0].code}</span>
                  <span className="text-muted-foreground" aria-hidden="true">
                    →
                  </span>
                  <span className="truncate text-muted-foreground">{sampleLinks[0].url}</span>
                  <span className="ml-auto text-xs text-muted-foreground">307</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What it does — rows parted by hairlines */}
        <section className="container py-20 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
            <div>
              <h2>What a link does here</h2>
              <p className="lead mt-4 text-muted-foreground">
                Four controls per link, no analytics scripts, no tracking pixels.
              </p>
            </div>
            <div className="border-t border-border">
              {capabilities.map((c) => (
                <div
                  key={c.title}
                  className="grid gap-1 border-b border-border py-6 sm:grid-cols-[10rem_1fr] sm:gap-8"
                >
                  <h3 className="text-base font-medium">{c.title}</h3>
                  <p className="text-sm text-muted-foreground">{c.line}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* The product at work — graphite panel, the dashboard's own shape */}
        <section className="container pb-20 sm:pb-24">
          <div className="grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
            <div className="order-2 lg:order-1">
              <div className="graphite overflow-hidden rounded-card">
                <div className="flex items-center justify-between border-b border-graphite-2 px-5 py-3">
                  <span className="font-display text-sm font-medium">Your links</span>
                  <span className="mono text-xs text-graphite-muted">
                    {sampleLinks.length} active
                  </span>
                </div>
                <div className="divide-y divide-graphite-2">
                  {sampleLinks.map((l) => (
                    <div
                      key={l.code}
                      className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-baseline gap-x-2 px-3 py-3.5 sm:gap-x-3 sm:px-5"
                    >
                      <span className="mono text-sm text-accent-2">/{l.code}</span>
                      <span className="text-graphite-muted" aria-hidden="true">
                        →
                      </span>
                      <span className="mono truncate text-sm text-graphite-muted">{l.url}</span>
                      <span
                        className={`mono ml-auto text-xs ${l.status === "active" ? "text-accent-2" : "text-graphite-muted line-through"}`}
                      >
                        {l.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <h2>Every link, one table</h2>
              <p className="lead mt-4 text-muted-foreground">
                Codes, destinations, expiry and status in a single ruled list. Edit or delete any
                row; copy the short URL with one click.
              </p>
              <Link to="/auth/register" className="key mt-6 min-h-11!">
                Open the dashboard
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Close — a band that repeats the job's action */}
        <section className="border-t border-border bg-paper-2">
          <div className="container flex flex-col items-start gap-6 py-16 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="max-w-xl text-(--text-display-s)">
              Your next link is seven characters away.
            </h2>
            <Link to="/auth/register" className="key key--primary shrink-0">
              Create a link
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
