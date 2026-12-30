import { check, sleep } from "k6";
import exec from "k6/execution";
import type { TestConfig } from "../config/environment.ts";
import {
  createFixtures,
  createLink,
  createShortUrl,
  loginAll,
  type Session,
} from "../helpers/auth.ts";
import {
  fixtureDestination,
  pick,
  uniqueDestination,
} from "../helpers/data.ts";
import { del, get, json, patch, type ApiResponse } from "../helpers/http.ts";
import type { ShortCodeResponse, ShortLink } from "../types";

export interface Fixture {
  code: string;
  url: string;
}

export interface JourneyContext {
  config: TestConfig;
  sessions: Session[];
  fixtures: Fixture[][];
}

const FIXTURE_COUNT = 8;

// setup() for all perf tests: one login per user + a fixture pool per user.
export function setupContext(config: TestConfig): JourneyContext {
  const sessions = loginAll(config);
  const fixtures = sessions.map((s, i) =>
    createFixtures(
      config,
      s,
      Array.from({ length: FIXTURE_COUNT }, (_, j) =>
        fixtureDestination(config, i * FIXTURE_COUNT + j),
      ),
    ),
  );
  return { config, sessions, fixtures };
}

function sessionFor(ctx: JourneyContext): {
  session: Session;
  fixtures: Fixture[];
} {
  const i = (exec.vu.idInTest - 1) % ctx.sessions.length;
  return { session: ctx.sessions[i], fixtures: ctx.fixtures[i] ?? [] };
}

const okOrLimited = (r: ApiResponse, status: number) =>
  r.status === status || r.status === 429;

function redirectFlow(ctx: JourneyContext): void {
  const all = ctx.fixtures.flat();
  if (!all.length) return;
  const f = pick(all);
  const res = get(ctx.config, `/${f.code}`, {
    endpoint: "redirect.resolve",
    redirects: 0,
  });
  check(res, {
    "redirect 307 or rate-limited": (r) => okOrLimited(r, 307),
    "redirect Location set": (r) =>
      r.status === 429 || (r.headers["Location"] ?? "").startsWith("http"),
  });
}

function readsFlow(ctx: JourneyContext): void {
  const { session, fixtures } = sessionFor(ctx);
  const roll = Math.random();
  if (roll < 0.3 || !fixtures.length) {
    const res = get(ctx.config, "/api/v1/auth/me", {
      endpoint: "auth.me",
      cookie: session.cookie,
    });
    check(res, { "auth/me 200 or rate-limited": (r) => okOrLimited(r, 200) });
    return;
  }
  if (roll < 0.65) {
    const res = get(ctx.config, "/api/v1/links", {
      endpoint: "links.list",
      cookie: session.cookie,
    });
    check(res, {
      "links list 200 or rate-limited": (r) => okOrLimited(r, 200),
      "links list is array": (r) =>
        r.status !== 200 || Array.isArray(json<unknown>(r)),
    });
    return;
  }
  const f = pick(fixtures);
  const res = get(ctx.config, `/api/v1/links/${f.code}`, {
    endpoint: "links.get",
    cookie: session.cookie,
  });
  check(res, {
    "link get 200 or rate-limited": (r) => okOrLimited(r, 200),
    "link get returns code": (r) => {
      if (r.status !== 200) return true;
      try {
        return json<ShortLink>(r).code === f.code;
      } catch {
        return false;
      }
    },
  });
}

// Full self-cleaning lifecycle: create -> read -> disable -> 404 -> enable -> delete.
function writesFlow(ctx: JourneyContext): void {
  const { session } = sessionFor(ctx);
  const url = uniqueDestination(ctx.config);
  const created = createLink(ctx.config, session.cookie, url);
  if (created.status === 429) return;
  const ok = check(created, {
    "link create 201": (r) => r.status === 201,
    "link create returns code": (r) => {
      if (r.status !== 201) return true;
      try {
        return typeof json<ShortCodeResponse>(r).code === "string";
      } catch {
        return false;
      }
    },
  });
  if (!ok || created.status !== 201) return;

  const code = json<ShortCodeResponse>(created).code;
  const path = `/api/v1/links/${code}`;
  const opts = { cookie: session.cookie };

  get(ctx.config, path, { ...opts, endpoint: "links.get" });

  const disabled = patch(ctx.config, path, {
    ...opts,
    endpoint: "links.update",
    body: { is_active: false },
  });
  check(disabled, {
    "link disable 200 or rate-limited": (r) => okOrLimited(r, 200),
  });
  if (disabled.status === 200) {
    const gone = get(ctx.config, `/${code}`, {
      endpoint: "redirect.resolve",
      redirects: 0,
      expectedStatuses: [404],
    });
    check(gone, {
      "disabled link redirect 404": (r) => r.status === 404 || r.status === 429,
    });
  }

  patch(ctx.config, path, {
    ...opts,
    endpoint: "links.update",
    body: { is_active: true },
  });
  const deleted = del(ctx.config, path, { ...opts, endpoint: "links.delete" });
  check(deleted, {
    "link delete 204 or rate-limited": (r) => okOrLimited(r, 204),
  });
}

function miscFlow(ctx: JourneyContext): void {
  const roll = Math.random();
  if (roll < 0.4) {
    const res = get(ctx.config, "/api/v1/links", {
      endpoint: "links.list.unauth",
      expectedStatuses: [401],
    });
    check(res, { "unauth links list 401": (r) => r.status === 401 });
  } else if (roll < 0.7) {
    const res = get(ctx.config, "/api/v1/auth/me", {
      endpoint: "auth.me.unauth",
      expectedStatuses: [401],
    });
    check(res, { "unauth auth/me 401": (r) => r.status === 401 });
  } else {
    const res = get(ctx.config, "/zzzzzzz", {
      endpoint: "redirect.missing",
      redirects: 0,
      expectedStatuses: [404],
    });
    check(res, {
      "unknown code 404": (r) => r.status === 404 || r.status === 429,
    });
  }
}

// Legacy POST /api/v1/urls, cleaned up via the links API.
function legacyCreateFlow(ctx: JourneyContext): void {
  const { session } = sessionFor(ctx);
  const res = createShortUrl(
    ctx.config,
    session.cookie,
    uniqueDestination(ctx.config),
  );
  if (res.status === 429) return;
  const ok = check(res, {
    "legacy create 201": (r) => r.status === 201,
    "legacy create returns code": (r) => {
      if (r.status !== 201) return true;
      try {
        return typeof json<ShortCodeResponse>(r).code === "string";
      } catch {
        return false;
      }
    },
  });
  if (ok && res.status === 201) {
    del(ctx.config, `/api/v1/links/${json<ShortCodeResponse>(res).code}`, {
      endpoint: "links.delete",
      cookie: session.cookie,
    });
  }
}

const WEIGHTS = { redirect: 0.55, reads: 0.25, writes: 0.15, misc: 0.05 };

export function runIteration(ctx: JourneyContext): void {
  const roll = Math.random();
  const readsAt = WEIGHTS.redirect;
  const writesAt = readsAt + WEIGHTS.reads;
  if (roll < readsAt) redirectFlow(ctx);
  else if (roll < writesAt) readsFlow(ctx);
  else if (roll < writesAt + WEIGHTS.writes) {
    if (Math.random() < 0.15) legacyCreateFlow(ctx);
    else writesFlow(ctx);
  } else miscFlow(ctx);
  sleep(0.5 + Math.random() * 1.5);
}
