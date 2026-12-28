import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, QrCode as QrCodeIcon } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "#/components/ui/button.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";

type Props = {
  value: string;
  filename: string;
};

export const QrCode = ({ value, filename }: Props) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setDataUrl(null);
    setError(false);

    QRCode.toDataURL(value, { margin: 1, width: 320 })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError(true);
        return undefined;
      });

    return () => {
      cancelled = true;
    };
  }, [value]);

  return (
    <div className="flex flex-col items-center gap-4">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR code for ${value}`}
          className="size-56 rounded-lg bg-white p-2"
        />
      ) : error ? (
        <div className="flex size-56 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground">
          <QrCodeIcon className="size-6" />
          <span className="text-xs">Couldn't generate QR code</span>
        </div>
      ) : (
        <Skeleton className="size-56" />
      )}
      <a
        href={dataUrl ?? undefined}
        download={filename}
        aria-disabled={!dataUrl}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          !dataUrl && "pointer-events-none opacity-50",
        )}
      >
        <Download />
        Download PNG
      </a>
    </div>
  );
};
