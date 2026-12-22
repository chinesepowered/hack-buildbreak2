import { defineApp } from "convex/server";
import { v } from "convex/values";
import rateLimiter from "@convex-dev/rate-limiter/convex.config";
import staticHosting from "@convex-dev/static-hosting/convex.config";

// The website is served from "/" by the static hosting component; our own endpoints
// (the Hedra webhook) sit under "/api".
const app = defineApp({
  httpPrefix: "/api",
  env: {
    /** Mints short-lived speech tokens. Without it, workers type their answers. */
    ASSEMBLYAI_API_KEY: v.optional(v.string()),
    /** How many speech sessions the AssemblyAI account may start each minute. 5 if free, 200 if paid. */
    ASSEMBLYAI_SESSIONS_PER_MINUTE: v.optional(v.string()),
    /** Overrides Hedra's published webhook key. Only the tests set it. */
    HEDRA_WEBHOOK_PUBLIC_KEY: v.optional(v.string()),
  },
});
app.use(rateLimiter);
app.use(staticHosting, { httpPrefix: "/" });

export default app;
