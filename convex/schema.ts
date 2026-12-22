import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const span = v.object({ start: v.number(), end: v.number() });

export const point = v.object({
  id: v.string(),
  label: v.string(),
  en: v.string(),
  accept: v.array(v.string()),
  limit: v.optional(v.union(v.literal("min"), v.literal("max"))),
});
export const line = v.object({ id: v.string(), text: v.string(), en: v.string() });
export const question = v.object({
  id: v.string(),
  text: v.string(),
  en: v.string(),
  covers: v.string(),
  points: v.array(point),
  inOrder: v.optional(v.boolean()),
  refuse: v.optional(v.array(v.string())),
  right: v.string(),
  wrong: v.string(),
});
export const script = v.object({
  language: v.string(),
  title: v.string(),
  lines: v.array(line),
  questions: v.array(question),
});
export const cue = v.object({
  id: v.string(),
  start: v.number(),
  end: v.number(),
  words: v.array(v.object({ a: v.number(), b: v.number(), s: v.number(), e: v.number() })),
});
export const timeline = v.object({ duration: v.number(), cues: v.array(cue) });

/** Where the picture and sound come from. A Hedra clip lives in our own file storage. */
export const media = v.union(
  v.object({ kind: v.literal("puppet"), audio: v.string(), mouth: v.string() }),
  v.object({ kind: v.literal("video"), file: v.id("_storage") }),
);

export const source = v.union(v.literal("sample"), v.literal("hedra"), v.literal("simulated"));

export const scene = v.union(
  v.object({ kind: v.literal("drawn"), id: v.string() }),
  v.object({ kind: v.literal("photo"), file: v.id("_storage") }),
);

export const crewStatus = v.union(
  v.literal("joined"),
  v.literal("watching"),
  v.literal("answering"),
  v.literal("needs_person"),
  v.literal("signed"),
);

export const renderStep = v.union(v.literal("scene"), v.literal("voice"), v.literal("avatar"));

export default defineSchema({
  /** One safety talk on one site on one day. Deleted with everything in it once it expires. */
  talks: defineTable({
    code: v.string(),
    keyHash: v.string(),
    title: v.string(),
    place: v.optional(v.string()),
    source,
    status: v.union(v.literal("draft"), v.literal("live")),
    scene,
    languages: v.array(v.string()),
    practiceStarted: v.optional(v.boolean()),
    expiresAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_expiresAt", ["expiresAt"]),

  /** The talk in one language. Frozen when it goes out, so a record shows what was really said. */
  briefings: defineTable({
    talkId: v.id("talks"),
    language: v.string(),
    script,
    timeline: v.optional(timeline),
    /** Missing until Hedra has finished the video. */
    media: v.optional(media),
  }).index("by_talkId_and_language", ["talkId", "language"]),

  crew: defineTable({
    talkId: v.id("talks"),
    name: v.string(),
    language: v.string(),
    tokenHash: v.string(),
    practice: v.boolean(),
    status: crewStatus,
    /** Which question they are on, and how often they have missed it. */
    question: v.number(),
    misses: v.number(),
    signedAt: v.optional(v.number()),
    signedBy: v.optional(v.union(v.literal("voice"), v.literal("typed"), v.literal("supervisor"))),
  })
    .index("by_talkId", ["talkId"])
    .index("by_tokenHash", ["tokenHash"]),

  /** What each worker is saying right now. Changes several times a second, so it lives alone. */
  live: defineTable({
    talkId: v.id("talks"),
    crewId: v.id("crew"),
    text: v.string(),
  })
    .index("by_talkId", ["talkId"])
    .index("by_crewId", ["crewId"]),

  /** When each recent speech session starts. Keeps us inside AssemblyAI's limit per minute. */
  speechStarts: defineTable({ at: v.number() }).index("by_at", ["at"]),

  answers: defineTable({
    talkId: v.id("talks"),
    crewId: v.id("crew"),
    questionId: v.string(),
    question: v.string(),
    transcript: v.string(),
    by: v.union(v.literal("voice"), v.literal("typed")),
    passed: v.boolean(),
    hits: v.array(v.object({ point: v.string(), en: v.string(), spans: v.array(span) })),
    missed: v.array(v.object({
      point: v.string(),
      en: v.string(),
      why: v.union(v.literal("unsaid"), v.literal("denied"), v.literal("maybe"), v.literal("limit"), v.literal("order")),
      spans: v.array(span),
    })),
    ruledOut: v.array(span),
    /** The version of the sign-off rule that judged this answer. */
    rule: v.string(),
  })
    .index("by_talkId", ["talkId"])
    .index("by_crewId", ["crewId"]),

  /** One Hedra job. The row exists before the job does, so its webhook always has a home. */
  renders: defineTable({
    talkId: v.id("talks"),
    step: renderStep,
    model: v.string(),
    language: v.optional(v.string()),
    /** Which line a voice job speaks. */
    cue: v.optional(v.string()),
    /** Goes live with the video when an avatar job finishes. */
    timeline: v.optional(timeline),
    secretHash: v.string(),
    jobId: v.optional(v.string()),
    status: v.union(
      v.literal("queued"),
      v.literal("running"),
      v.literal("saving"),
      v.literal("done"),
      v.literal("failed"),
    ),
    file: v.optional(v.id("_storage")),
    error: v.optional(v.string()),
    /** How long Hedra worked on it. */
    tookMs: v.optional(v.number()),
  })
    .index("by_talkId", ["talkId"])
    .index("by_jobId", ["jobId"]),
});
