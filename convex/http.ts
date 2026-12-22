import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";
import { verifyDelivery } from "./lib/hedraWebhook";

type Payload = {
  job_id?: string;
  status?: string;
  outputs?: { url?: string | null; error?: { message?: string } | null }[];
  metrics?: { processing_time_ms?: number } | null;
  error?: { message?: string } | null;
};

const http = httpRouter();

/** Hedra posts here when a job finishes: /api/hedra/<render id>?s=<secret> */
http.route({
  pathPrefix: "/hedra/",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.arrayBuffer();
    const delivery = await verifyDelivery(
      request.headers, body, Date.now(), env.HEDRA_WEBHOOK_PUBLIC_KEY,
    );
    if (!delivery) return new Response("Bad signature", { status: 401 });

    const address = new URL(request.url);
    const payload = JSON.parse(new TextDecoder().decode(body)) as Payload;
    const output = payload.outputs?.[0];
    const outcome = await ctx.runMutation(internal.renders.arrived, {
      renderId: address.pathname.split("/").pop() ?? "",
      secret: address.searchParams.get("s") ?? "",
      jobId: payload.job_id ?? delivery.id,
      redelivery: delivery.redelivery,
      url: payload.status === "COMPLETED" ? (output?.url ?? null) : null,
      error: payload.error?.message ?? output?.error?.message ?? null,
      tookMs: payload.metrics?.processing_time_ms ?? null,
    });
    return new Response(null, { status: outcome === "refused" ? 403 : 200 });
  }),
});

export default http;
