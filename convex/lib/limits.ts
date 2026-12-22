import { DAY, HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";

/** Nobody signs in, so these keep one visitor from using up the site or our speech credit. */
export const limits = new RateLimiter(components.rateLimiter, {
  newTalk: { kind: "token bucket", rate: 40, period: MINUTE, capacity: 40 },
  /** Per talk. */
  join: { kind: "token bucket", rate: 40, period: MINUTE, capacity: 40 },
  /** Per worker. */
  answer: { kind: "token bucket", rate: 20, period: MINUTE, capacity: 10 },
  /** Per talk: how often someone can open the microphone. */
  listen: { kind: "token bucket", rate: 90, period: HOUR, capacity: 40 },
  /** Whole site, in seconds of speech recognition. */
  listeningSeconds: { kind: "token bucket", rate: 3 * 60 * 60, period: DAY, capacity: 2 * 60 * 60 },
});
