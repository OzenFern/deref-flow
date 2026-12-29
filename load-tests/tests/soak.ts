import { loadConfig } from "../config/environment.ts";
import { runIteration, setupContext } from "../scenarios/user_journey.ts";

const config = loadConfig();

export const setup = () => setupContext(config);
export { runIteration as default };

export const options = {
  scenarios: {
    soak: {
      executor: "constant-vus",
      vus: config.soakVUs,
      duration: config.soakDuration,
      gracefulStop: "30s",
    },
  },
  thresholds: {
    checks: ["rate>0.9"],
    http_req_failed: ["rate<0.02"],
    "http_req_duration{endpoint:redirect.resolve}": ["p(95)<2000"],
    http_req_duration: ["p(95)<3000"],
    iteration_duration: ["p(95)<15000"],
  },
};
