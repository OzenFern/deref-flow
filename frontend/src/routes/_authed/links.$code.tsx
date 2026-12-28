import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { type Link as ShortLink, linkQuery, shortUrl } from "#/lib/links.ts";
import { ApiError } from "#/lib/api.ts";
import { Badge } from "#/components/ui/badge.tsx";
import { Button } from "#/components/ui/button.tsx";
import { CopyButton } from "#/components/copy-button.tsx";
import { DeleteLinkDialog } from "#/components/dialogs/delete-link-dialog.tsx";
import { QrCode } from "#/components/qr-code.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card.tsx";
import { UpsertLinkDialog } from "#/components/dialogs/upsert-link-dialog.tsx";
import { formatExpiry } from "#/lib/utils.ts";

export const Route = createFileRoute("/_authed/links/$code")({
  loader: ({ context, params: { code } }) => context.queryClient.query(linkQuery(code)),
  component: LinkDetailPage,
});

function DetailSkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

function LinkDetail({ link }: { link: ShortLink }) {
  return (
    <div className="grid max-w-xl gap-6">
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft />
          Back to links
        </Link>
      </div>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-2xl font-semibold text-link">/{link.code}</h1>
          <Badge variant={link.is_active ? "secondary" : "outline"}>
            {link.is_active ? "Active" : "Disabled"}
          </Badge>
        </div>
        <a
          href={link.original_url}
          target="_blank"
          rel="noreferrer"
          className="break-all font-mono text-sm text-link hover:underline"
        >
          {link.original_url}
        </a>
        <p className="text-sm text-muted-foreground">
          {link.expires_at ? `Expires ${formatExpiry(link.expires_at)}` : "No expiry"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={shortUrl(link.code)}>Copy short URL</CopyButton>
        <UpsertLinkDialog
          link={link}
          trigger={
            <Button variant="outline">
              <Pencil />
              Edit
            </Button>
          }
        />
        <DeleteLinkDialog link={link} />
      </div>

      <Card className="max-w-xs">
        <CardHeader>
          <CardTitle>QR code</CardTitle>
          <CardDescription>Scan to open the short link.</CardDescription>
        </CardHeader>
        <CardContent>
          <QrCode value={shortUrl(link.code)} filename={`deref-flow-${link.code}.png`} />
        </CardContent>
      </Card>
    </div>
  );
}

function LinkDetailPage() {
  const { code } = Route.useParams();
  const query = useQuery(linkQuery(code));

  if (query.isPending) return <DetailSkeleton />;

  if (query.isError) {
    return (
      <div className="grid max-w-xl gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft />
          Back to links
        </Link>
        <div className="rounded-xl border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">
            {query.error instanceof ApiError && query.error.status === 404
              ? "Link not found."
              : "Failed to load this link."}
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return <LinkDetail link={query.data} />;
}
