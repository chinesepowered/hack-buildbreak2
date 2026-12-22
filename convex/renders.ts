import { ConvexError, v } from "convex/values";
import { isSampleLang } from "../shared/languages";
import { samplePlayback } from "../shared/samples";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalAction, internalMutation, mutation, query, type MutationCtx,
} from "./_generated/server";
import { findBriefing, findTalk, requireTalk } from "./lib/access";
import { hashSecret } from "./lib/secrets";
import { renderStep, timeline } from "./schema";
import { SIMULATED_TALK } from "./studio";

const MAX_RENDERS = 160;
const MAX_FILE_BYTES = 80 * 1024 * 1024;
const DOWNLOAD_TRIES = 4;

/** How long each step pretends to take in a simulated run. */
const SIMULATED_MS = { scene: 2600, voice: 1200, avatar: 5200 };

async function requireRender(ctx: MutationCtx, args: { talkId: string; key: string; renderId: Id<"renders"> }) {
  const talk = await requireTalk(ctx, args.talkId, args.key);
  const render = await ctx.db.get("renders", args.renderId);
  if (!render || render.talkId !== talk._id) throw new ConvexError("That recording isn't part of this talk.");
  return { talk, render };
}

/**
 * Makes room for a Hedra job before it is submitted. The visitor's browser submits it with their own
 * key; the webhook address contains this row's id and a one-time secret we only keep a hash of.
 */
export const begin = mutation({
  args: {
    talkId: v.string(),
    key: v.string(),
    step: renderStep,
    model: v.string(),
    language: v.optional(v.string()),
    cue: v.optional(v.string()),
    timeline: v.optional(timeline),
    secret: v.string(),
  },
  handler: async (ctx, args) => {
    const talk = await requireTalk(ctx, args.talkId, args.key);
    if (talk.source === "sample") throw new ConvexError("Built-in talks don't use Hedra jobs.");
    const secretHash = await hashSecret(args.secret);
    if (!secretHash) throw new ConvexError("That webhook secret isn't valid.");
    const renders = await ctx.db
      .query("renders")
      .withIndex("by_talkId", (q) => q.eq("talkId", talk._id))
      .take(MAX_RENDERS);
    if (renders.length >= MAX_RENDERS) throw new ConvexError("This talk has used all its recordings.");

    if (args.step !== "scene") {
      const briefing = args.language ? await findBriefing(ctx, talk._id, args.language) : null;
      if (!briefing) throw new ConvexError("Approve the script before recording it.");
      if (args.step === "avatar" && talk.source === "hedra") {
        const spoken = [...briefing.script.lines, ...briefing.script.questions].map((item) => item.id);
        const cues = args.timeline?.cues.map((cue) => cue.id) ?? [];
        if (spoken.join() !== cues.join()) throw new ConvexError("The recording doesn't match the script.");
      }
    }
    return ctx.db.insert("renders", {
      talkId: talk._id,
      step: args.step,
      model: args.model.slice(0, 80),
      language: args.language,
      cue: args.cue,
      timeline: args.timeline,
      secretHash,
      status: "queued",
    });
  },
});

export const submitted = mutation({
  args: { talkId: v.string(), key: v.string(), renderId: v.id("renders"), jobId: v.string() },
  handler: async (ctx, args) => {
    const { talk, render } = await requireRender(ctx, args);
    if (render.status !== "queued") return; // The webhook was faster than this call.
    await ctx.db.patch("renders", render._id, { jobId: args.jobId.slice(0, 120), status: "running" });
    if (talk.source === "simulated") {
      await ctx.scheduler.runAfter(SIMULATED_MS[render.step], internal.renders.finishSimulated, {
        renderId: render._id,
      });
    }
  },
});

export const gaveUp = mutation({
  args: { talkId: v.string(), key: v.string(), renderId: v.id("renders"), error: v.string() },
  handler: async (ctx, args) => {
    const { render } = await requireRender(ctx, args);
    if (render.status === "done") return;
    await ctx.db.patch("renders", render._id, { status: "failed", error: args.error.slice(0, 300) });
  },
});

/** For local development, where Hedra can't reach us: the browser fetches the result and uploads it. */
export const delivered = mutation({
  args: { talkId: v.string(), key: v.string(), renderId: v.id("renders"), file: v.id("_storage") },
  handler: async (ctx, args) => {
    const { talk, render } = await requireRender(ctx, args);
    if (talk.source !== "hedra") throw new ConvexError("Only Hedra jobs deliver files.");
    if (render.status === "done") await ctx.storage.delete(args.file);
    else await finish(ctx, render, args.file);
  },
});

export const list = query({
  args: { talkId: v.string(), key: v.string() },
  handler: async (ctx, args) => {
    const talk = await findTalk(ctx, args.talkId, args.key);
    if (!talk) return [];
    const renders = await ctx.db
      .query("renders")
      .withIndex("by_talkId", (q) => q.eq("talkId", talk._id))
      .take(MAX_RENDERS);
    return Promise.all(
      renders.map(async ({ _id, _creationTime, step, model, language, cue, status, error, tookMs, file }) => ({
        id: _id, at: _creationTime, step, model, language, cue, status, error, tookMs,
        url: file ? await ctx.storage.getUrl(file) : null,
      })),
    );
  },
});

/** A signed Hedra webhook. Answers how the endpoint should respond. */
export const arrived = internalMutation({
  args: {
    renderId: v.string(),
    secret: v.string(),
    jobId: v.string(),
    redelivery: v.boolean(),
    url: v.union(v.string(), v.null()),
    error: v.union(v.string(), v.null()),
    tookMs: v.union(v.number(), v.null()),
  },
  handler: async (ctx, args): Promise<"ok" | "gone" | "refused"> => {
    const id = ctx.db.normalizeId("renders", args.renderId);
    const render = id && (await ctx.db.get("renders", id));
    if (!render) return "gone"; // The talk was deleted. Accept it, or Hedra retries for hours.

    // Hedra signs for every customer with one key, so a valid signature alone isn't enough: the
    // address must carry this row's secret, and the job must be the one we submitted.
    if (render.secretHash !== (await hashSecret(args.secret))) return "refused";
    if (render.jobId && render.jobId !== args.jobId) return "refused";

    const settled = render.status === "saving" || render.status === "done" || render.status === "failed";
    if (settled && !(args.redelivery && render.status === "failed")) return "ok";

    const facts = { jobId: args.jobId, tookMs: args.tookMs ?? undefined };
    if (!args.url || args.error) {
      await ctx.db.patch("renders", render._id, {
        ...facts, status: "failed", error: args.error ?? "Hedra sent no file.",
      });
      return "ok";
    }
    await ctx.db.patch("renders", render._id, { ...facts, status: "saving", error: undefined });
    await ctx.scheduler.runAfter(0, internal.renders.save, { renderId: render._id, url: args.url, attempt: 1 });
    return "ok";
  },
});

/** Hedra's links expire, so the file moves into our own storage. */
export const save = internalAction({
  args: { renderId: v.id("renders"), url: v.string(), attempt: v.number() },
  handler: async (ctx, args) => {
    try {
      if (new URL(args.url).protocol !== "https:") throw new Error("not https");
      const response = await fetch(args.url);
      if (!response.ok) throw new Error(`status ${response.status}`);
      if (Number(response.headers.get("content-length") ?? 0) > MAX_FILE_BYTES) throw new Error("too large");
      const file = await response.blob();
      if (!/^(video|audio|image)\//.test(file.type)) throw new Error(`unexpected type ${file.type}`);
      const stored = await ctx.storage.store(file);
      await ctx.runMutation(internal.renders.saved, { renderId: args.renderId, file: stored });
    } catch (error) {
      console.error("Saving a Hedra result failed", error);
      if (args.attempt < DOWNLOAD_TRIES) {
        await ctx.scheduler.runAfter(args.attempt * 3000, internal.renders.save, { ...args, attempt: args.attempt + 1 });
      } else {
        await ctx.runMutation(internal.renders.saveFailed, { renderId: args.renderId });
      }
    }
  },
});

export const saved = internalMutation({
  args: { renderId: v.id("renders"), file: v.id("_storage") },
  handler: async (ctx, args) => {
    const render = await ctx.db.get("renders", args.renderId);
    if (!render || render.status === "done") await ctx.storage.delete(args.file);
    else await finish(ctx, render, args.file);
  },
});

export const saveFailed = internalMutation({
  args: { renderId: v.id("renders") },
  handler: async (ctx, args) => {
    const render = await ctx.db.get("renders", args.renderId);
    if (!render || render.status === "done") return;
    await ctx.db.patch("renders", render._id, {
      status: "failed", error: "We couldn't download the finished file from Hedra.",
    });
  },
});

/** A finished job goes live at once, even if the supervisor has closed the page. */
async function finish(ctx: MutationCtx, render: Doc<"renders">, file: Id<"_storage">) {
  await ctx.db.patch("renders", render._id, { status: "done", file, error: undefined });
  if (render.step === "scene") {
    await ctx.db.patch("talks", render.talkId, { scene: { kind: "photo", file } });
  }
  if (render.step === "avatar" && render.language) {
    const briefing = await findBriefing(ctx, render.talkId, render.language);
    if (!briefing) return;
    await ctx.db.patch("briefings", briefing._id, {
      timeline: render.timeline,
      media: { kind: "video", file },
    });
    await ctx.db.patch("talks", render.talkId, { status: "live" });
  }
}

/** The simulated counterpart of `finish`: no file, no Hedra, only the prepared example. */
export const finishSimulated = internalMutation({
  args: { renderId: v.id("renders") },
  handler: async (ctx, args) => {
    const render = await ctx.db.get("renders", args.renderId);
    const talk = render && (await ctx.db.get("talks", render.talkId));
    if (!render || talk?.source !== "simulated" || render.status !== "running") return;
    await ctx.db.patch("renders", render._id, { status: "done" });
    if (render.step !== "avatar" || !render.language || !isSampleLang(render.language)) return;
    const briefing = await findBriefing(ctx, talk._id, render.language);
    if (!briefing) return;
    await ctx.db.patch("briefings", briefing._id, samplePlayback(SIMULATED_TALK, render.language));
    await ctx.db.patch("talks", talk._id, { status: "live" });
  },
});
