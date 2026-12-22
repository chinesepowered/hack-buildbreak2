import { ConvexError, v } from "convex/values";
import { checkAnswer } from "../shared/answerCheck";
import { RULE } from "../shared/rule";
import { MAX_MISSES } from "../shared/review";
import type { PublicBriefing } from "../shared/types";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { findBriefing, findMember, requireMember, requireTalk, sceneFor } from "./lib/access";
import { limits } from "./lib/limits";
import { hashSecret } from "./lib/secrets";
import { MAX_CREW, talkByCode } from "./talks";

const MAX_TRANSCRIPT = 600;

export const join = mutation({
  args: { code: v.string(), token: v.string(), name: v.string(), language: v.string() },
  handler: async (ctx, args) => {
    const talk = await talkByCode(ctx, args.code);
    if (!talk || talk.status !== "live") throw new ConvexError("This talk isn't open. Check the code.");
    await limits.limit(ctx, "join", { key: talk._id, throws: true });

    const tokenHash = await hashSecret(args.token);
    if (!tokenHash) throw new ConvexError("Reload the page and try again.");
    const already = await findMember(ctx, args.token);
    if (already) return already._id;

    const name = args.name.replace(/\s+/g, " ").trim().slice(0, 40);
    if (!name) throw new ConvexError("Write your name first.");
    const briefing = await findBriefing(ctx, talk._id, args.language);
    if (!briefing?.media) throw new ConvexError("This talk isn't ready in that language yet.");
    return addMember(ctx, talk._id, { name, language: args.language, tokenHash, practice: false });
  },
});

export async function addMember(
  ctx: MutationCtx,
  talkId: Id<"talks">,
  member: Pick<Doc<"crew">, "name" | "language" | "tokenHash" | "practice">,
): Promise<Id<"crew">> {
  const crew = await ctx.db
    .query("crew")
    .withIndex("by_talkId", (q) => q.eq("talkId", talkId))
    .take(MAX_CREW);
  if (crew.length >= MAX_CREW) throw new ConvexError("This talk is full.");
  const crewId = await ctx.db.insert("crew", { ...member, talkId, status: "joined", question: 0, misses: 0 });
  await ctx.db.insert("live", { talkId, crewId, text: "" });
  return crewId;
}

async function publicBriefing(ctx: QueryCtx, briefing: Doc<"briefings">): Promise<PublicBriefing | null> {
  const { script, timeline, media } = briefing;
  if (!timeline || !media) return null;
  return {
    language: script.language,
    title: script.title,
    lines: script.lines,
    // The facts and accepted phrases stay on the server, so a phone can't be used to look them up.
    questions: script.questions.map(({ id, text, en, covers, points }) => ({
      id, text, en, covers, facts: points.length,
    })),
    timeline,
    media:
      media.kind === "video"
        ? { kind: "video", url: (await ctx.storage.getUrl(media.file)) ?? "" }
        : media,
  };
}

/** The worker's own view of the talk. */
export const me = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const member = await findMember(ctx, args.token);
    if (!member) return null;
    const [talk, briefing] = await Promise.all([
      ctx.db.get("talks", member.talkId),
      findBriefing(ctx, member.talkId, member.language),
    ]);
    const playable = briefing && (await publicBriefing(ctx, briefing));
    if (!talk || !playable) return null;
    return {
      name: member.name,
      language: member.language,
      status: member.status,
      question: member.question,
      misses: member.misses,
      signedAt: member.signedAt ?? null,
      signedBy: member.signedBy ?? null,
      talk: { code: talk.code, source: talk.source, scene: await sceneFor(ctx, talk.scene) },
      briefing: playable,
    };
  },
});

export const move = mutation({
  args: { token: v.string(), to: v.union(v.literal("watching"), v.literal("answering")) },
  handler: async (ctx, args) => {
    const member = await requireMember(ctx, args.token);
    await moveTo(ctx, member, args.to);
  },
});

export async function moveTo(ctx: MutationCtx, member: Doc<"crew">, to: "watching" | "answering") {
  if (member.status === "signed" || member.status === "needs_person" || member.status === to) return;
  await ctx.db.patch("crew", member._id, { status: to });
}

/** The words so far, while the worker is still speaking. */
export const say = mutation({
  args: { token: v.string(), text: v.string() },
  handler: async (ctx, args) => {
    const member = await requireMember(ctx, args.token);
    if (member.status === "answering") await showWords(ctx, member._id, args.text);
  },
});

export async function showWords(ctx: MutationCtx, crewId: Id<"crew">, text: string) {
  const row = await ctx.db
    .query("live")
    .withIndex("by_crewId", (q) => q.eq("crewId", crewId))
    .unique();
  const next = text.slice(0, MAX_TRANSCRIPT);
  if (row && row.text !== next) await ctx.db.patch("live", row._id, { text: next });
}

export const answer = mutation({
  args: {
    token: v.string(),
    questionId: v.string(),
    transcript: v.string(),
    by: v.union(v.literal("voice"), v.literal("typed")),
  },
  handler: async (ctx, args) => {
    const member = await requireMember(ctx, args.token);
    await limits.limit(ctx, "answer", { key: member._id, throws: true });
    return judge(ctx, member, args.questionId, args.transcript, args.by);
  },
});

/** Runs an answer through the sign-off rule, writes it down, and decides what happens next. */
export async function judge(
  ctx: MutationCtx,
  member: Doc<"crew">,
  questionId: string,
  transcript: string,
  by: "voice" | "typed",
) {
  const briefing = await findBriefing(ctx, member.talkId, member.language);
  const questions = briefing?.script.questions ?? [];
  const question = questions[member.question];
  const settled = member.status === "signed" || member.status === "needs_person";
  if (!question || question.id !== questionId || settled) {
    throw new ConvexError("That question is already answered.");
  }

  const said = transcript.trim().slice(0, MAX_TRANSCRIPT);
  const result = checkAnswer(said, question, member.language);
  const fact = (id: string) => question.points.find((point) => point.id === id)!;
  await ctx.db.insert("answers", {
    talkId: member.talkId,
    crewId: member._id,
    questionId,
    question: question.en,
    transcript: said,
    by,
    passed: result.passed,
    hits: result.hits.map((hit) => ({ ...hit, en: fact(hit.point).en })),
    missed: result.missed.map((miss) => ({ ...miss, en: fact(miss.point).en })),
    ruledOut: result.ruledOut,
    rule: RULE.version,
  });
  await showWords(ctx, member._id, "");

  const last = member.question === questions.length - 1;
  const misses = result.passed ? 0 : member.misses + 1;
  const next = result.passed ? (last ? "done" : "next") : misses >= MAX_MISSES ? "person" : "again";
  await ctx.db.patch("crew", member._id, {
    misses,
    question: next === "next" ? member.question + 1 : member.question,
    status: next === "done" ? "signed" : next === "person" ? "needs_person" : "watching",
    ...(next === "done" ? { signedAt: Date.now(), signedBy: by } : {}),
  });

  return {
    next,
    transcript: said,
    // The worker sees what counted. What was missing they have to hear again, not read.
    hits: result.hits.map((hit) => ({ label: fact(hit.point).label, spans: hit.spans })),
    replay: question.covers,
  } as const;
}

/** The supervisor has talked with someone face to face: sign them off, or let them try again. */
export const settle = mutation({
  args: {
    talkId: v.string(),
    key: v.string(),
    crewId: v.id("crew"),
    as: v.union(v.literal("signed"), v.literal("again")),
  },
  handler: async (ctx, args) => {
    const talk = await requireTalk(ctx, args.talkId, args.key);
    const member = await ctx.db.get("crew", args.crewId);
    if (!member || member.talkId !== talk._id) throw new ConvexError("That person isn't in this talk.");
    if (member.status === "signed") return;
    await showWords(ctx, member._id, "");
    await ctx.db.patch(
      "crew",
      member._id,
      args.as === "signed"
        ? { status: "signed", signedAt: Date.now(), signedBy: "supervisor" }
        : { status: "watching", misses: 0 },
    );
  },
});
