import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { buttonVariants } from "#/components/ui/button.tsx";

export const NotFound = () => (
  <div className="flex min-h-[60svh] flex-col items-center justify-center gap-4 text-center">
    <p className="font-mono text-sm text-link">404</p>
    <h1 className="text-2xl font-semibold">Page not found</h1>
    <p className="text-sm text-muted-foreground">
      The page you’re looking for doesn’t exist or may have been moved.
    </p>
    <Link to="/" className={cn(buttonVariants({ variant: "outline" }))}>
      Back to home
    </Link>
  </div>
);
