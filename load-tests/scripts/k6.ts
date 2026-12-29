import { spawnSync } from "node:child_process";

const DEFAULTS: Record<string, string> = {
  BASE_URL: "http://127.0.0.1:3000",
  TARGET_ENV: "local",
  LOAD_MAX_VUS: "50",
  STRESS_MAX_VUS: "200",
  SPIKE_VUS: "100",
  SOAK_VUS: "10",
  SOAK_DURATION: "30m",
};

const env = { ...DEFAULTS };
for (const [key, value] of Object.entries(process.env)) {
  if (value) env[key] = value;
}

function die(msg: string): never {
  console.error(`[load-tests] ${msg}`);
  process.exit(1);
}

function req(name: string): string {
  const v = env[name]?.trim();
  if (!v) die(`missing required variable ${name} (see .env.example)`);
  return v;
}

const baseUrl = req("BASE_URL").replace(/\/+$/, "");
let parsed: URL;
try {
  parsed = new URL(baseUrl);
} catch {
  die(`BASE_URL is not a valid URL: "${baseUrl}"`);
}
if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
  die(`BASE_URL must be http(s): "${baseUrl}"`);
}
if (parsed.username || parsed.password) {
  die(`BASE_URL must not contain credentials: "${baseUrl}"`);
}
if (!parsed.hostname) die(`BASE_URL has no host: "${baseUrl}"`);
const hostname = parsed.hostname.toLowerCase();

const targetEnv = (env.TARGET_ENV || "local").trim().toLowerCase();
if (!["local", "staging", "production"].includes(targetEnv)) {
  die(`TARGET_ENV must be local|staging|production, got "${targetEnv}"`);
}
const loopback = ["localhost", "127.0.0.1", "::1"].includes(hostname);
if (targetEnv === "production" && env.ALLOW_PRODUCTION !== "true") {
  die("refusing TARGET_ENV=production without ALLOW_PRODUCTION=true");
}
if (!loopback && targetEnv === "local") {
  die(
    `non-loopback BASE_URL "${hostname}" requires TARGET_ENV=staging|production`,
  );
}

const EMAIL_RE = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;

req("TEST_USER_EMAIL");
req("TEST_USER_PASSWORD");
if (env.TEST_USER_EMAIL?.trim() && !EMAIL_RE.test(env.TEST_USER_EMAIL.trim())) {
  die(`TEST_USER_EMAIL is not a valid email: "${env.TEST_USER_EMAIL.trim()}"`);
}
if (env.TEST_USER_EMAILS?.trim() || env.TEST_USER_PASSWORDS?.trim()) {
  const emails = (env.TEST_USER_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const passwords = (env.TEST_USER_PASSWORDS ?? "")
    .split(",")
    .map((s) => s.trim());
  if (
    !emails.length ||
    emails.length !== passwords.length ||
    passwords.some((p) => !p)
  ) {
    die(
      "TEST_USER_EMAILS and TEST_USER_PASSWORDS must be comma lists of equal length",
    );
  }
  const bad = emails.find((e) => !EMAIL_RE.test(e));
  if (bad) die(`TEST_USER_EMAILS contains an invalid email: "${bad}"`);
}

for (const name of [
  "LOAD_MAX_VUS",
  "STRESS_MAX_VUS",
  "SPIKE_VUS",
  "SOAK_VUS",
]) {
  const v = env[name];
  if (v !== undefined && (!/^\d+$/.test(v) || Number(v) <= 0)) {
    die(`${name} must be a positive integer, got "${v}"`);
  }
}

const soakDuration = env.SOAK_DURATION?.trim() || "30m";
if (!/^\d+(?:\.\d+)?[smh]$/.test(soakDuration)) {
  die(`invalid SOAK_DURATION: "${soakDuration}"`);
}

const [test, ...args] = process.argv.slice(2);
const tests = ["smoke", "load", "stress", "spike", "soak"];
if (!test || !tests.includes(test)) {
  console.error(`usage: bun scripts/k6.ts <${tests.join("|")}> [k6 args...]`);
  process.exit(1);
}

const result = spawnSync(
  "k6",
  ["run", ...args, "--out", `json=results/${test}.json`, `tests/${test}.ts`],
  { env, stdio: "inherit", shell: process.platform === "win32" },
);
process.exit(result.status ?? 1);
