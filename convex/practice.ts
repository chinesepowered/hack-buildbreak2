import { v } from "convex/values";
import type { Script } from "../shared/types";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation } from "./_generated/server";
import { addMember, judge, moveTo, showWords } from "./crew";
import { findBriefing, requireTalk } from "./lib/access";
import { limits } from "./lib/limits";

/**
 * A practice crew, so one person can see a whole site use the board. Their lines are scripted, but
 * everything after that is real: the same rule judges them and the same board shows them. The
 * board and the record label them "practice".
 */
type Member = { name: string; language: string; arrives: number; pace: number; plan: ("right" | "wrong")[][] };

const CAST: Member[] = [
  { name: "Luis", language: "es", arrives: 700, pace: 1, plan: [["right"], ["wrong", "right"]] },
  { name: "Thiago", language: "pt", arrives: 2600, pace: 1.15, plan: [["right"], ["right"]] },
  { name: "Minh", language: "vi", arrives: 4300, pace: 0.95, plan: [["right"], ["right"]] },
  { name: "Wei", language: "zh", arrives: 6900, pace: 1.2, plan: [["right"], ["right"]] },
  { name: "Dana", language: "en", arrives: 8600, pace: 1.05, plan: [["right"], ["wrong", "wrong"]] },
];

type Move =
  | { after: number; do: "watch" | "listen" }
  | { after: number; do: "say" | "answer"; text: string; question: string };

/** The answer as it would appear word by word (or, in Chinese, a couple of characters at a time). */
function unfold(text: string): string[] {
  const parts = text.includes(" ") ? text.match(/\S+\s*/g)! : text.match(/.{1,2}/gu)!;
  return parts.map((_, i) => parts.slice(0, i + 1).join("").trim());
}

export function movesFor(member: Member, script: Script): Move[] {
  const moves: Move[] = [{ after: 1300, do: "watch" }];
  script.questions.forEach((question, i) => {
    const tries = member.plan[i] ?? (member.plan.length > i ? [] : ["right" as const]);
    tries.forEach((kind, attempt) => {
      const text = question[kind];
      moves.push({ after: i === 0 && attempt === 0 ? 6200 : 2600, do: "listen" });
      for (const words of unfold(text)) moves.push({ after: 330, do: "say", text: words, question: question.id });
      moves.push({ after: 650, do: "answer", text, question: question.id });
    });
  });
  // Someone who needs a person stops there: the supervisor has to act.
  const stuck = member.plan.findIndex((tries) => tries.at(-1) === "wrong");
  if (stuck >= 0) {
    const last = moves.findLastIndex((move) => "question" in move && move.question === script.questions[stuck]?.id);
    if (last >= 0) moves.length = last + 1;
  }
  return moves.map((move) => ({ ...move, after: Math.round(move.after * member.pace) }));
}

export const start = mutation({
  args: { talkId: v.string(), key: v.string() },
  handler: async (ctx, args) => {
    const talk = await requireTalk(ctx, args.talkId, args.key);
    if (talk.practiceStarted) return;
    await limits.limit(ctx, "newTalk", { throws: true });
    await ctx.db.patch("talks", talk._id, { practiceStarted: true });
    for (const [index, member] of CAST.entries()) {
      if (!talk.languages.includes(member.language)) continue;
      await ctx.scheduler.runAfter(member.arrives, internal.practice.arrive, { talkId: talk._id, index });
    }
  },
});

export const arrive = internalMutation({
  args: { talkId: v.id("talks"), index: v.number() },
  handler: async (ctx, { talkId, index }) => {
    const member = CAST[index];
    const briefing = await findBriefing(ctx, talkId, member.language);
    if (!(await ctx.db.get("talks", talkId)) || !briefing?.media) return;
    const crewId = await addMember(ctx, talkId, {
      name: member.name,
      language: member.language,
      tokenHash: `practice:${talkId}:${index}`,
      practice: true,
    });
    const [first] = movesFor(member, briefing.script);
    await ctx.scheduler.runAfter(first.after, internal.practice.act, { crewId, index, step: 0 });
  },
});

export const act = internalMutation({
  args: { crewId: v.id("crew"), index: v.number(), step: v.number() },
  handler: async (ctx, { crewId, index, step }) => {
    const member = await ctx.db.get("crew", crewId);
    // Gone, or the supervisor already dealt with them.
    if (!member || member.status === "signed" || member.status === "needs_person") return;
    const briefing = await findBriefing(ctx, member.talkId, member.language);
    if (!briefing) return;
    const moves = movesFor(CAST[index], briefing.script);
    const move = moves[step];
    if (!move) return;
    if (move.do === "watch") await moveTo(ctx, member, "watching");
    if (move.do === "listen") await moveTo(ctx, member, "answering");
    if (move.do === "say") await showWords(ctx, crewId, move.text);
    if (move.do === "answer") await answerAs(ctx, member, move);
    const next = moves[step + 1];
    if (next) await ctx.scheduler.runAfter(next.after, internal.practice.act, { crewId, index, step: step + 1 });
  },
});

async function answerAs(
  ctx: Parameters<typeof judge>[0],
  member: Doc<"crew">,
  move: { text: string; question: string },
) {
  await judge(ctx, member, move.question, move.text, "voice");
}
