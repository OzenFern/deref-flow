import { sessionQuery, useAuth } from "#/lib/session.ts";
import { useQueryClient } from "@tanstack/react-query";

export const SessionErrorBanner = () => {
  const { status, error } = useAuth();
  const queryClient = useQueryClient();

  if (status !== "error" || !error) return null;

  return (
    <div
      role="alert"
      className="flex items-center justify-center gap-3 bg-destructive/10 px-4 py-2 text-sm text-destructive"
    >
      <span>Couldn&apos;t verify your session: {error.message}</span>
      <button
        type="button"
        className="font-medium underline underline-offset-4"
        onClick={() => void queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey })}
      >
        Retry
      </button>
    </div>
  );
};
