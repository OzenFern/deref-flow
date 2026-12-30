import { useEffect, useSyncExternalStore } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import api, { ApiError } from "./api";

export type SessionUser = { user_id: string };

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: async (): Promise<SessionUser | null> => {
    try {
      return await api<SessionUser>("/api/v1/auth/me");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },
  staleTime: Infinity,
  gcTime: Infinity,
  retry: false,
});

type AuthStatus = "pending" | "authenticated" | "anonymous" | "error";

type AuthState = {
  status: AuthStatus;
  user: SessionUser | null;
  error: Error | null;
};

let state: AuthState = { status: "pending", user: null, error: null };
const listeners = new Set<() => void>();

const setAuthState = (next: AuthState) => {
  state = next;
  for (const listener of listeners) listener();
};

export const publishSession = (user: SessionUser | null, error: Error | null) => {
  setAuthState({
    status: error ? "error" : user ? "authenticated" : "anonymous",
    user,
    error,
  });
};

const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
};

const getSnapshot = () => state;
const getServerSnapshot = (): AuthState => ({ status: "pending", user: null, error: null });

export const getAuthState = getSnapshot;
export const useAuth = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

/**
 * Fetches the session once and mirrors it into the auth store.
 * Mount once near the root; read state everywhere else via useAuth().
 */
export const useSessionSync = () => {
  const query = useQuery(sessionQuery);

  useEffect(() => {
    if (query.isPending) return;

    if (query.isError) {
      publishSession(null, query.error);
      return;
    }

    publishSession(query.data, null);
  }, [query.isPending, query.isError, query.data]);
};
