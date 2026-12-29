export interface TestUser {
  email: string;
  password: string;
}

export interface TestConfig {
  baseUrl: string;
  users: TestUser[];
  runId: string;
  loadMaxVUs: number;
  stressMaxVUs: number;
  spikeVUs: number;
  soakVUs: number;
  soakDuration: string;
}

function int(
  env: Record<string, string>,
  name: string,
  fallback: number,
): number {
  const v = Number.parseInt(env[name] ?? "", 10);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

export function loadConfig(): TestConfig {
  const env = __ENV;
  const baseUrl = (env.BASE_URL ?? "").trim().replace(/\/+$/, "");

  const users: TestUser[] = [
    {
      email: (env.TEST_USER_EMAIL ?? "").trim(),
      password: env.TEST_USER_PASSWORD ?? "",
    },
  ];
  const emails = (env.TEST_USER_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const passwords = (env.TEST_USER_PASSWORDS ?? "")
    .split(",")
    .map((s) => s.trim());
  emails.forEach((email, i) =>
    users.push({ email, password: passwords[i] ?? "" }),
  );

  return {
    baseUrl,
    users,
    runId: (env.TEST_RUN_ID || `run-${Date.now()}`).trim(),
    loadMaxVUs: int(env, "LOAD_MAX_VUS", 50),
    stressMaxVUs: int(env, "STRESS_MAX_VUS", 200),
    spikeVUs: int(env, "SPIKE_VUS", 100),
    soakVUs: int(env, "SOAK_VUS", 10),
    soakDuration: env.SOAK_DURATION?.trim() || "30m",
  };
}
