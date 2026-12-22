import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, env, internalMutation, query } from "./_generated/server";
import { findBriefing, requireMember, requireTalk } from "./lib/access";
import { limits } from "./lib/limits";

export const SPEECH_MODEL = "assemblyai-stt-3-7-realtime-agent";

/** Longest a microphone can stay open. AssemblyAI ends the session itself at this point. */
const WORKER_SECONDS = 60;
const SUPERVISOR_SECONDS = 120;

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
 */
export const token = action({
  args: { caller },
  handler: async (
    ctx,
    args,
  ): Promise<{ token: string; model: string; languages: string[]; keyterms: string[]; seconds: number }> => {
    const apiKey = env.ASSEMBLYAI_API_KEY;
    if (!apiKey) throw new ConvexError("Voice isn't set up here. Type your answer instead.");
    const session = await ctx.runMutation(internal.speech.reserve, args);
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

export const reserve = internalMutation({
  args: { caller },
  handler: async (ctx, { caller }) => {
    if (caller.as === "supervisor") {
      const talk = await requireTalk(ctx, caller.talkId, caller.key);
      await limits.limit(ctx, "listen", { key: talk._id, throws: true });
      await limits.limit(ctx, "listeningSeconds", { count: SUPERVISOR_SECONDS, throws: true });
      return { languages: ["en"], keyterms: SITE_WORDS, seconds: SUPERVISOR_SECONDS };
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
      languages: [...new Set([member.language, "en"])],
      keyterms: member.language === "zh" ? [] : [...words].slice(0, 40),
      seconds: WORKER_SECONDS,
    };
  },
});
