import { check, group } from "k6";
import { loadConfig } from "../config/environment.ts";
import { login, register } from "../helpers/auth.ts";
import {
  del,
  get,
  json,
  patch,
  post,
  type ApiResponse,
} from "../helpers/http.ts";
import { uniqueDestination } from "../helpers/data.ts";
import type {
  ApiError,
  HealthLiveResponse,
  HealthReadyResponse,
  ShortCodeResponse,
  ShortLink,
  UserResponse,
} from "../types";

// Smoke: whole API surface, 1 VU / 1 iteration. Run first against any env.
const config = loadConfig();

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    checks: ["rate>0.95"],
    http_req_failed: ["rate<0.01"],
    "http_req_duration{endpoint:auth.login}": ["p(95)<2000"],
    "http_req_duration{endpoint:links.create}": ["p(95)<2000"],
    "http_req_duration{endpoint:redirect.resolve}": ["p(95)<1000"],
  },
};

const codeOf = (r: ApiResponse) => {
  try {
    return json<ShortCodeResponse>(r).code;
  } catch {
    return "";
  }
};

// 429 is expected app behaviour (rate limiting), not a failure.
const ok = (r: ApiResponse, status: number) =>
  r.status === status || r.status === 429;

export default function () {
  let cookie = "";
  let userId = "";
  let code = "";

  group("public", () => {
    const root = get(config, "/", { endpoint: "root" });
    check(root, {
      "GET / 200": (r) => ok(r, 200),
      "GET / greeting": (r) => r.body.includes("Deref"),
    });

    const live = get(config, "/health/live", { endpoint: "health.live" });
    check(live, {
      "live 200": (r) => ok(r, 200),
      "live alive": (r) => {
        try {
          return json<HealthLiveResponse>(r).status === "alive";
        } catch {
          return false;
        }
      },
    });

    const ready = get(config, "/health/ready", { endpoint: "health.ready" });
    check(ready, {
      "ready 200": (r) => ok(r, 200),
      "ready db up": (r) => {
        try {
          const b = json<HealthReadyResponse>(r);
          return b.status === "ready" && b.database.status === "up";
        } catch {
          return false;
        }
      },
    });

    const missing = get(config, "/zzzzzzz", {
      endpoint: "redirect.missing",
      redirects: 0,
      expectedStatuses: [404],
    });
    check(missing, { "unknown code 404": (r) => ok(r, 404) });
  });

  group("auth", () => {
    const me = get(config, "/api/v1/auth/me", {
      endpoint: "auth.me.unauth",
      expectedStatuses: [401, 429],
    });
    check(me, { "unauth me 401": (r) => ok(r, 401) });

    const bad = post(config, "/api/v1/auth/login", {
      endpoint: "auth.login",
      body: { email: config.users[0].email, password: "wrong-password" },
      expectedStatuses: [401, 429],
    });
    check(bad, {
      "bad login 401": (r) => ok(r, 401),
      "error body": (r) => {
        if (r.status === 429) return true;
        try {
          return json<ApiError>(r).error.length > 0;
        } catch {
          return false;
        }
      },
    });

    const email = `k6-smoke-${config.runId}@example.com`;
    const password = `k6-${config.runId}-password!`;
    const reg = register(config, email, password);
    check(reg, {
      "register 201": (r) => ok(r, 201),
      "register user_id": (r) =>
        r.status !== 201 || typeof json<UserResponse>(r).user_id === "string",
    });
    const dup = register(config, email, password);
    check(dup, { "duplicate register 409": (r) => ok(r, 409) });

    const session = login(config, config.users[0]);
    cookie = session.cookie;
    userId = session.userId;
  });

  group("links", () => {
    const unauth = post(config, "/api/v1/links", {
      endpoint: "links.create.unauth",
      body: { url: "https://example.com/x" },
      expectedStatuses: [401, 429],
    });
    check(unauth, { "unauth create 401": (r) => ok(r, 401) });

    const invalid = post(config, "/api/v1/links", {
      endpoint: "links.create",
      cookie,
      body: { url: "not-a-url" },
      expectedStatuses: [400, 429],
    });
    check(invalid, { "invalid url 400": (r) => ok(r, 400) });

    const created = post(config, "/api/v1/links", {
      endpoint: "links.create",
      cookie,
      body: { url: uniqueDestination(config) },
    });
    check(created, { "create 201": (r) => ok(r, 201) });
    code = created.status === 201 ? codeOf(created) : "";

    if (code) {
      const list = get(config, "/api/v1/links", {
        endpoint: "links.list",
        cookie,
      });
      check(list, {
        "list 200": (r) => ok(r, 200),
        "list has code": (r) => {
          if (r.status === 429) return true;
          if (r.status !== 200) return false;
          try {
            return json<ShortLink[]>(r).some((l) => l.code === code);
          } catch {
            return false;
          }
        },
      });

      const one = get(config, `/api/v1/links/${code}`, {
        endpoint: "links.get",
        cookie,
      });
      check(one, {
        "get 200": (r) => ok(r, 200),
        "get original_url": (r) => {
          if (r.status === 429) return true;
          if (r.status !== 200) return false;
          try {
            return json<ShortLink>(r).original_url.startsWith("https://");
          } catch {
            return false;
          }
        },
      });

      const empty = patch(config, `/api/v1/links/${code}`, {
        endpoint: "links.update",
        cookie,
        body: {},
        expectedStatuses: [400, 429],
      });
      check(empty, { "empty PATCH 400": (r) => ok(r, 400) });

      const past = patch(config, `/api/v1/links/${code}`, {
        endpoint: "links.update",
        cookie,
        body: { expires_at: "2000-01-01T00:00:00Z" },
        expectedStatuses: [400, 429],
      });
      check(past, { "past expires_at 400": (r) => ok(r, 400) });

      patch(config, `/api/v1/links/${code}`, {
        endpoint: "links.update",
        cookie,
        body: { is_active: false },
      });
      const gone = get(config, `/${code}`, {
        endpoint: "redirect.resolve",
        redirects: 0,
        expectedStatuses: [404],
      });
      check(gone, { "disabled redirect 404": (r) => ok(r, 404) });

      patch(config, `/api/v1/links/${code}`, {
        endpoint: "links.update",
        cookie,
        body: { is_active: true },
      });
      const redirect = get(config, `/${code}`, {
        endpoint: "redirect.resolve",
        redirects: 0,
      });
      check(redirect, {
        "active redirect 307": (r) => ok(r, 307),
        "redirect Location": (r) =>
          r.status === 429 || (r.headers["Location"] ?? "").startsWith("http"),
      });

      const deleted = del(config, `/api/v1/links/${code}`, {
        endpoint: "links.delete",
        cookie,
      });
      check(deleted, { "delete 204": (r) => ok(r, 204) });
      const afterDelete = get(config, `/${code}`, {
        endpoint: "redirect.resolve",
        redirects: 0,
        expectedStatuses: [404],
      });
      check(afterDelete, { "deleted redirect 404": (r) => ok(r, 404) });
      code = "";
    }
  });

  group("legacy urls", () => {
    const res = post(config, "/api/v1/urls", {
      endpoint: "urls.create",
      cookie,
      body: { url: uniqueDestination(config) },
    });
    check(res, { "legacy create 201": (r) => ok(r, 201) });
    const legacyCode = res.status === 201 ? codeOf(res) : "";
    if (legacyCode) {
      const redirect = get(config, `/${legacyCode}`, {
        endpoint: "redirect.resolve",
        redirects: 0,
      });
      check(redirect, { "legacy redirect 307": (r) => ok(r, 307) });
      del(config, `/api/v1/links/${legacyCode}`, {
        endpoint: "links.delete",
        cookie,
      });
    }
  });

  group("logout", () => {
    const me = get(config, "/api/v1/auth/me", { endpoint: "auth.me", cookie });
    check(me, {
      "me user_id": (r) => {
        if (r.status === 429) return true;
        if (r.status !== 200) return false;
        try {
          return json<UserResponse>(r).user_id === userId;
        } catch {
          return false;
        }
      },
    });
    const logout = post(config, "/api/v1/auth/logout", {
      endpoint: "auth.logout",
      cookie,
      expectedStatuses: [204, 429],
    });
    check(logout, { "logout 204": (r) => ok(r, 204) });
    const after = get(config, "/api/v1/auth/me", {
      endpoint: "auth.me.unauth",
      expectedStatuses: [401, 429],
    });
    check(after, { "me after logout 401": (r) => ok(r, 401) });
  });
}
