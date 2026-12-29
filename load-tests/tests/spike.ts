import { loadConfig } from "../config/environment.ts";
import { runIteration, setupContext } from "../scenarios/user_journey.ts";

const config = loadConfig();

export const setup = () => setupContext(config);
export { runIteration as default };

export const options = {
  scenarios: {
    spike: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "1m", target: 10 },
        { duration: "30s", target: config.spikeVUs },
        { duration: "1m", target: config.spikeVUs },
        { duration: "2m", target: 10 },
        { duration: "1m", target: 0 },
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
