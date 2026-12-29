import { loadConfig } from "../config/environment.ts";
import { runIteration, setupContext } from "../scenarios/user_journey.ts";

const config = loadConfig();

export const setup = () => setupContext(config);
export { runIteration as default };

export const options = {
  scenarios: {
    stress: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "1m", target: 20 },
        { duration: "4m", target: config.stressMaxVUs },
        { duration: "4m", target: config.stressMaxVUs },
        { duration: "2m", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    checks: ["rate>0.7"],
    http_req_failed: ["rate<0.15"],
    "http_req_duration{endpoint:redirect.resolve}": ["p(95)<5000"],
    http_req_duration: ["p(95)<5000"],
  },
};
