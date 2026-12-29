import exec from "k6/execution";
import type { TestConfig } from "../config/environment.ts";

export function uniqueDestination(config: TestConfig): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `https://example.com/k6/${config.runId}/vu${exec.vu.idInTest}/it${exec.vu.iterationInInstance}/${rand}`;
}

export function fixtureDestination(config: TestConfig, index: number): string {
  return `https://example.com/k6-fixture/${config.runId}/link${index}`;
}

export function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
