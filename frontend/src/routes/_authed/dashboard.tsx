import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Link2Off, Pencil, QrCode } from "lucide-react";
import { cn } from "cn";
import { linksQuery, shortUrl, type Link as ShortLink } from "#/lib/links.ts";
import { ApiError } from "#/lib/api.ts";
import { Badge } from "#/components/ui/badge.tsx";
import { Button, buttonVariants } from "#/components/ui/button.tsx";
import { CopyButton } from "#/components/copy-button.tsx";
import { DeleteLinkDialog } from "#/components/dialogs/delete-link-dialog.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { UpsertLinkDialog } from "#/components/dialogs/upsert-link-dialog.tsx";
import { formatExpiry } from "#/lib/utils.ts";

export const Route = createFileRoute("/_authed/dashboard")({ component: DashboardPage });

function LinkRow({ link }: { link: ShortLink }) {
  return (
    <li className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <Link
          to="/links/$code"
          params={{ code: link.code }}
          className="font-mono text-sm font-medium text-link hover:underline"
        >
          /{link.code}
        </Link>
        <span className="text-muted-foreground" aria-hidden="true">
          →
        </span>
        <a
          href={link.original_url}
          target="_blank"
          rel="noreferrer"
          title={link.original_url}
          className="min-w-0 flex-1 truncate text-sm hover:underline"
        >
          {link.original_url}
        </a>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge variant={link.is_active ? "secondary" : "outline"}>
          {link.is_active ? "Active" : "Disabled"}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {link.expires_at ? `Expires ${formatExpiry(link.expires_at)}` : "No expiry"}
        </span>
        <div className="ml-auto flex items-center">
          <CopyButton text={shortUrl(link.code)} />
          <UpsertLinkDialog
            link={link}
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Edit /${link.code}`}>
                <Pencil />
              </Button>
            }
          />
          <DeleteLinkDialog link={link} />
          <Link
            to="/links/$code"
            params={{ code: link.code }}
            aria-label={`Details for /${link.code}`}
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
          >
            <QrCode />
          </Link>
        </div>
      </div>
    </li>
  );
}

function LinkList({ links }: { links: ShortLink[] }) {
  const [showDisabled, setShowDisabled] = useState(false);
  const active = links.filter((l) => l.is_active);
  const disabled = links.filter((l) => !l.is_active);

  return (
    <div className="grid gap-3">
      {active.length === 0 && disabled.length > 0 && (
        <p className="text-sm text-muted-foreground">No active links.</p>
      )}
      <ul className="grid gap-3">
        {active.map((link) => (
          <LinkRow key={link.id} link={link} />
        ))}
      </ul>
      {disabled.length > 0 && (
        <div>
          <button
            type="button"
            aria-expanded={showDisabled}
            onClick={() => setShowDisabled((v) => !v)}
            className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronDown
              className={cn("size-4 transition-transform", showDisabled && "rotate-180")}
            />
            Disabled links ({disabled.length})
          </button>
          {showDisabled && (
            <ul className="mt-3 grid gap-3">
              {disabled.map((link) => (
                <LinkRow key={link.id} link={link} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function DashboardPage() {
  const query = useQuery(linksQuery);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Links</h1>
        <UpsertLinkDialog />
      </div>

      {query.isPending ? (
        <div className="grid gap-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : query.isError ? (
        <div className="rounded-xl border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">
            {query.error instanceof ApiError ? query.error.message : "Failed to load links."}
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      ) : query.data.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <Link2Off className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 font-medium">No links yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first short link to get started.
          </p>
          <UpsertLinkDialog
            trigger={
              <Button size="sm" className="mt-4">
                New link
              </Button>
            }
          />
        </div>
      ) : (
        <LinkList links={query.data} />
      )}
    </div>
  );
}
