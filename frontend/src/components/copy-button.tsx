import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "#/components/ui/button.tsx";

export const CopyButton = ({ text, children }: { text: string; children?: ReactNode }) => {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => setCopied(false));
  };

  return (
    <Button type="button" variant="ghost" size="sm" onClick={copy}>
      {copied ? <Check /> : <Copy />}
      {children ?? (copied ? "Copied" : "Copy")}
    </Button>
  );
};
