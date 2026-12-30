import { check, sleep } from "k6";
import http from "k6/http";
import type { TestConfig, TestUser } from "../config/environment.ts";
import type { ShortLink, UserResponse } from "../types";
import { json, post, type ApiResponse } from "./http.ts";

export interface Session {
  cookie: string;
  userId: string;
}

function cookieOf(res: ApiResponse): string {
  const setCookie = res.headers["Set-Cookie"] ?? "";
  const m = setCookie.match(/deref-flow-session=([^;]+)/);
  return m ? `deref-flow-session=${m[1]}` : "";
}

function retryAfter(res: ApiResponse): number {
  const s = Number.parseInt(res.headers["Retry-After"] ?? "", 10);
  return Number.isFinite(s) && s > 0 ? Math.min(s, 15) : 3;
}

export function login(config: TestConfig, user: TestUser): Session {
  for (let attempt = 1; attempt <= 4; attempt++) {
    // throwaway jar keeps the session cookie out of the VU's default jar
    const res = post(config, "/api/v1/auth/login", {
      endpoint: "auth.login",
      body: { email: user.email, password: user.password },
      jar: new http.CookieJar(),
      expectedStatuses: [401, 429],
    });
    if (res.status === 429) {
      if (attempt === 4)
        throw new Error(`login rate-limited for ${user.email}`);
      sleep(retryAfter(res));
      continue;
    }
    check(res, {
      "login returns 200": (r) => r.status === 200,
      "login returns user_id": (r) => {
        try {
          return typeof json<UserResponse>(r).user_id === "string";
        } catch {
          return false;
        }
      },
    });
    const cookie = cookieOf(res);
    if (res.status !== 200 || !cookie) {
      throw new Error(
        `login for ${user.email} failed: HTTP ${res.status} ${res.body.slice(0, 200)}`,
      );
    }
    return { cookie, userId: json<UserResponse>(res).user_id };
  }
  throw new Error("unreachable");
}

export function register(
  config: TestConfig,
  email: string,
  password: string,
): ApiResponse {
  return post(config, "/api/v1/auth/register", {
    endpoint: "auth.register",
    body: { email, password },
    jar: new http.CookieJar(),
    expectedStatuses: [201, 400, 401, 409, 429],
  });
}

export function loginAll(config: TestConfig): Session[] {
  return config.users.map((u) => login(config, u));
}

export function createLink(config: TestConfig, cookie: string, url: string) {
  return post(config, "/api/v1/links", {
    endpoint: "links.create",
    cookie,
    body: { url },
  });
}

export function createShortUrl(
  config: TestConfig,
  cookie: string,
  url: string,
) {
  return post(config, "/api/v1/urls", {
    endpoint: "urls.create",
    cookie,
    body: { url },
  });
}

export function createFixtures(
  config: TestConfig,
  session: Session,
  urls: string[],
) {
  return urls.map((url) => {
    const res = createLink(config, session.cookie, url);
    if (res.status !== 201) {
      throw new Error(
        `fixture creation failed: ${res.status} ${res.body.slice(0, 200)}`,
      );
    }
    const link = json<ShortLink>(res);
    return { code: link.code, url: link.original_url };
  });
}
