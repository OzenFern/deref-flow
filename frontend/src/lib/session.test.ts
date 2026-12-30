import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { getAuthState, publishSession, sessionQuery } from "./session";

const user = { user_id: "00000000-0000-0000-0000-000000000001" };

afterEach(() => {
  vi.unstubAllGlobals();
  publishSession(null, null);
});

describe("auth store", () => {
  it("transitions between pending, authenticated, anonymous, and error", () => {
    expect(getAuthState().status).toBe("pending");

    publishSession(user, null);
    expect(getAuthState()).toEqual({ status: "authenticated", user, error: null });

    publishSession(null, null);
    expect(getAuthState()).toEqual({ status: "anonymous", user: null, error: null });

    const error = new Error("boom");
    publishSession(null, error);
    expect(getAuthState()).toEqual({ status: "error", user: null, error });
  });
});

describe("sessionQuery", () => {
  const run = () => (sessionQuery.queryFn as unknown as () => Promise<unknown>)();

  it("returns the user when /api/v1/auth/me succeeds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(user)),
    );

    await expect(run()).resolves.toEqual(user);
  });

  it("returns null on 401", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: "Not authenticated" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          }),
      ),
    );

    await expect(run()).resolves.toBeNull();
  });

  it("rethrows non-401 errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: "boom" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          }),
      ),
    );

    await expect(run()).rejects.toMatchObject({ status: 500 });
  });
});
