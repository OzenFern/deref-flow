import { loadConfig } from "../config/environment.ts";
import { runIteration, setupContext } from "../scenarios/user_journey.ts";

const config = loadConfig();

export const setup = () => setupContext(config);
export { runIteration as default };

export const options = {
  scenarios: {
    load: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "1m", target: 10 },
        { duration: "3m", target: config.loadMaxVUs },
        { duration: "5m", target: config.loadMaxVUs },
        { duration: "2m", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    checks: ["rate>0.9"],
    http_req_failed: ["rate<0.02"],
    "http_req_duration{endpoint:redirect.resolve}": ["p(95)<1000"],
    "http_req_duration{endpoint:links.list}": ["p(95)<1500"],
    "http_req_duration{endpoint:links.create}": ["p(95)<2000"],
    "http_req_duration{endpoint:auth.me}": ["p(95)<1000"],
  },
};
