import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, env, internalMutation, query, type MutationCtx } from "./_generated/server";
import { findBriefing, requireMember, requireTalk } from "./lib/access";
import { limits } from "./lib/limits";

export const SPEECH_MODEL = "assemblyai-stt-3-7-realtime-agent";

/** Longest a microphone can stay open. AssemblyAI ends the session itself at this point. */
const WORKER_SECONDS = 60;
const SUPERVISOR_SECONDS = 120;

/**
 * AssemblyAI limits how many sessions an account may start in a minute: 5 on the free plan. A crew
 * answers all at once, so starts are handed out here instead of being refused there.
 */
const FREE_SESSIONS_PER_MINUTE = 5;
const WINDOW_MS = 61_000; // One second more than a minute, because two clocks are involved.
const LONGEST_WAIT_MS = 50_000;

/** Words crews actually use on site, so the model expects them from a supervisor. */
const SITE_WORDS = [
  "trench", "trench box", "shoring", "spoil pile", "cave-in", "competent person", "guardrail",
  "scaffold", "harness", "tie-off", "lanyard", "rung", "side rails", "landing", "lockout tagout",
  "rebar caps", "toe board", "GFCI", "excavator", "swing radius",
];

const caller = v.union(
  v.object({ as: v.literal("worker"), token: v.string() }),
  v.object({ as: v.literal("supervisor"), talkId: v.string(), key: v.string() }),
);

/** Whether this deployment can listen at all. Without a speech key, people type instead. */
export const available = query({
  args: {},
  handler: async () => Boolean(env.ASSEMBLYAI_API_KEY),
});

/**
 * Hands the browser a one-minute pass to AssemblyAI, so audio goes straight there and our API key
 * never leaves the server. The pass covers one short streaming session and nothing else.
 *
 * When many people answer at once this waits for the next free start. The phone is recording by
 * then, so a worker can speak right away and the words catch up.
 */
export const token = action({
  args: { caller },
  handler: async (
    ctx,
    args,
  ): Promise<{ token: string; model: string; languages: string[]; keyterms: string[]; seconds: number }> => {
    const apiKey = env.ASSEMBLYAI_API_KEY;
    if (!apiKey) throw new ConvexError("Voice isn't set up here. Type your answer instead.");
    const { startAt, ...session } = await ctx.runMutation(internal.speech.reserve, args);
    if (startAt > Date.now()) await new Promise((resolve) => setTimeout(resolve, startAt - Date.now()));
    const response = await fetch("https://token.assemblyai.com/v1/token", {
      method: "POST",
      headers: { authorization: apiKey, "content-type": "application/json" },
      body: JSON.stringify({
        product: "streaming",
        expires_in_seconds: 60,
        max_session_duration_seconds: session.seconds,
        access: {
          tts: { enabled: false },
          speech_to_speech: { enabled: false },
          llm_gateway: { enabled: false },
        },
      }),
    });
    if (!response.ok) {
      console.error("AssemblyAI token request failed", response.status);
      throw new ConvexError("The microphone isn't available right now. Type your answer instead.");
    }
    const { token } = (await response.json()) as { token: string };
    return { token, model: SPEECH_MODEL, ...session };
  },
});

/** The earliest moment another session may start, now taken. */
async function takeStart(ctx: MutationCtx): Promise<number> {
  const perMinute = Math.min(500, Number(env.ASSEMBLYAI_SESSIONS_PER_MINUTE) || FREE_SESSIONS_PER_MINUTE);
  const now = Date.now();
  const latest = await ctx.db.query("speechStarts").withIndex("by_at").order("desc").take(perMinute);
  const startAt = latest.length < perMinute ? now : Math.max(now, latest[perMinute - 1].at + WINDOW_MS);
  if (startAt - now > LONGEST_WAIT_MS) {
    throw new ConvexError("Many people are answering at once. Type your answer, or try again in a minute.");
  }
  await ctx.db.insert("speechStarts", { at: startAt });
  const old = await ctx.db
    .query("speechStarts")
    .withIndex("by_at", (q) => q.lt("at", now - WINDOW_MS))
    .take(20);
  for (const row of old) await ctx.db.delete("speechStarts", row._id);
  return startAt;
}

export const reserve = internalMutation({
  args: { caller },
  handler: async (ctx, { caller }) => {
    if (caller.as === "supervisor") {
      const talk = await requireTalk(ctx, caller.talkId, caller.key);
      await limits.limit(ctx, "listen", { key: talk._id, throws: true });
      await limits.limit(ctx, "listeningSeconds", { count: SUPERVISOR_SECONDS, throws: true });
      return {
        languages: ["en"], keyterms: SITE_WORDS, seconds: SUPERVISOR_SECONDS, startAt: await takeStart(ctx),
      };
    }
    const member = await requireMember(ctx, caller.token);
    await limits.limit(ctx, "listen", { key: member.talkId, throws: true });
    await limits.limit(ctx, "listeningSeconds", { count: WORKER_SECONDS, throws: true });

    const briefing = await findBriefing(ctx, member.talkId, member.language);
    // Vocabulary from the whole talk, never the accepted answers: hinting those would make the
    // model hear what we hope for instead of what was said.
    const words = new Set<string>();
    for (const line of briefing?.script.lines ?? []) {
      for (const word of line.text.match(/\p{L}{6,}/gu) ?? []) words.add(word.toLowerCase());
    }
    return {
      // One language, not two: with English allowed as well, "ít nhất hai feet" came back as
      // "It's just high fit".
      languages: [member.language],
      keyterms: member.language === "zh" ? [] : [...words].slice(0, 40),
      seconds: WORKER_SECONDS,
      startAt: await takeStart(ctx),
    };
  },
});
