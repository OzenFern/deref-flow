import http from "k6/http";
import { Rate } from "k6/metrics";
import type { CookieJar, RefinedParams, RefinedResponse } from "k6/http";
import type { TestConfig } from "../config/environment.ts";

export type ApiResponse = RefinedResponse<"text">;

// 429 is expected app behaviour (rate limiting), tracked separately from failures.
const rateLimited = new Rate("rate_limited");

interface ReqOpts {
  endpoint: string;
  cookie?: string;
  body?: unknown;
  expectedStatuses?: number[];
  redirects?: number;
  jar?: CookieJar;
}

export function req(
  method: string,
  config: TestConfig,
  path: string,
  opts: ReqOpts,
): ApiResponse {
  const params: RefinedParams<"text"> = {
    headers: {
      Accept: "application/json",
      ...(opts.body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
      ...(opts.cookie ? { Cookie: opts.cookie } : {}),
    },
    tags: { endpoint: opts.endpoint, name: `${method} ${path}` },
    responseType: "text",
    responseCallback: http.expectedStatuses(
      { min: 200, max: 399 },
      429,
      ...(opts.expectedStatuses ?? []),
    ),
  };
  if (opts.redirects !== undefined) params.redirects = opts.redirects;
  if (opts.jar) params.jar = opts.jar;

  const res = http.request(
    method,
    `${config.baseUrl}${path}`,
    opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    params,
  );
  rateLimited.add(res.status === 429 ? 1 : 0, { endpoint: opts.endpoint });
  return res;
}

export const get = (c: TestConfig, p: string, o: ReqOpts) =>
  req("GET", c, p, o);
export const post = (c: TestConfig, p: string, o: ReqOpts) =>
  req("POST", c, p, o);
export const patch = (c: TestConfig, p: string, o: ReqOpts) =>
  req("PATCH", c, p, o);
export const del = (c: TestConfig, p: string, o: ReqOpts) =>
  req("DELETE", c, p, o);

export function json<T>(res: ApiResponse): T {
  return JSON.parse(res.body as string) as T;
}
