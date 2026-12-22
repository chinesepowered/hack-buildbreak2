import { ConvexError, v } from "convex/values";
import { SAMPLE_LANGUAGES } from "../shared/languages";
import { RULE } from "../shared/rule";
import { SAMPLES, SAMPLE_IDS, samplePlayback, sampleScript } from "../shared/samples";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { findTalk, requireTalk, sceneFor } from "./lib/access";
import { limits } from "./lib/limits";
import { hashSecret } from "./lib/secrets";

/** Names and answers are only kept as long as a site needs them. */
const LIFETIME_MS = 48 * 60 * 60 * 1000;
export const MAX_CREW = 60;

/** No 0/O or 1/I/L, because people read these off a board across a noisy site. */
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export async function createTalk(
  ctx: MutationCtx,
  key: string,
  fields: Pick<Doc<"talks">, "title" | "place" | "source" | "status" | "scene" | "languages">,
): Promise<{ talkId: Id<"talks">; code: string }> {
  await limits.limit(ctx, "newTalk", { throws: true });
  const keyHash = await hashSecret(key);
  if (!keyHash) throw new ConvexError("That supervisor key isn't valid.");

  let code: string;
  do {
    code = Array.from({ length: 6 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
  } while (await talkByCode(ctx, code));

  const talkId = await ctx.db.insert("talks", {
    ...fields,
    code,
    keyHash,
    rule: RULE.version,
    expiresAt: Date.now() + LIFETIME_MS,
  });
  return { talkId, code };
}

export function talkByCode(ctx: QueryCtx, code: string): Promise<Doc<"talks"> | null> {
  return ctx.db
    .query("talks")
    .withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
    .unique();
}

/** Opens one of the built-in talks. */
export const start = mutation({
  args: { key: v.string(), sample: v.string() },
  handler: async (ctx, args) => {
    const id = SAMPLE_IDS.find((known) => known === args.sample);
    if (!id) throw new ConvexError("We don't have that talk.");
    const opened = await createTalk(ctx, args.key, {
      title: SAMPLES[id].title.en,
      place: SAMPLES[id].place,
      source: "sample",
      status: "live",
      scene: { kind: "drawn", id },
      languages: [...SAMPLE_LANGUAGES],
    });
    for (const lang of SAMPLE_LANGUAGES) {
      await ctx.db.insert("briefings", {
        talkId: opened.talkId,
        language: lang,
        script: sampleScript(id, lang),
        ...samplePlayback(id, lang),
      });
    }
    return opened;
  },
});

async function languagesOf(ctx: QueryCtx, talk: Doc<"talks">) {
  const briefings = await ctx.db
    .query("briefings")
    .withIndex("by_talkId_and_language", (q) => q.eq("talkId", talk._id))
    .take(20);
  const ready = new Map(briefings.map((briefing) => [briefing.language, briefing]));
  return talk.languages.map((code) => ({
    code,
    title: ready.get(code)?.script.title ?? talk.title,
    ready: Boolean(ready.get(code)?.media),
  }));
}

function crewOf(ctx: QueryCtx, talkId: Id<"talks">) {
  return ctx.db
    .query("crew")
    .withIndex("by_talkId", (q) => q.eq("talkId", talkId))
    .take(MAX_CREW);
}

function answerForSupervisor(answer: Doc<"answers">) {
  const { questionId, question, transcript, by, passed, hits, missed, _creationTime } = answer;
  return { questionId, question, transcript, by, passed, hits, missed, at: _creationTime };
}

/** Everything on the supervisor's board. Null when the link is wrong or the talk has expired. */
export const board = query({
  args: { talkId: v.string(), key: v.string() },
  handler: async (ctx, args) => {
    const talk = await findTalk(ctx, args.talkId, args.key);
    if (!talk) return null;
    const english = await ctx.db
      .query("briefings")
      .withIndex("by_talkId_and_language", (q) => q.eq("talkId", talk._id))
      .first();
    const crew = await crewOf(ctx, talk._id);
    return {
      talk: {
        id: talk._id,
        code: talk.code,
        title: talk.title,
        place: talk.place ?? null,
        source: talk.source,
        status: talk.status,
        rule: talk.rule,
        practiceStarted: talk.practiceStarted ?? false,
        startedAt: talk._creationTime,
        expiresAt: talk.expiresAt,
        scene: await sceneFor(ctx, talk.scene),
        languages: await languagesOf(ctx, talk),
        questions: english?.script.questions.map((question) => ({
          text: question.en,
          facts: question.points.map((point) => point.en),
        })) ?? [],
      },
      crew: await Promise.all(
        crew.map(async (member) => {
          const last = await ctx.db
            .query("answers")
            .withIndex("by_crewId", (q) => q.eq("crewId", member._id))
            .order("desc")
            .first();
          return {
            id: member._id,
            name: member.name,
            language: member.language,
            practice: member.practice,
            status: member.status,
            question: member.question,
            misses: member.misses,
            joinedAt: member._creationTime,
            signedAt: member.signedAt ?? null,
            signedBy: member.signedBy ?? null,
            last: last && answerForSupervisor(last),
          };
        }),
      ),
    };
  },
});

/** What people are saying this second. Separate from the board so it can update on its own. */
export const heard = query({
  args: { talkId: v.string(), key: v.string() },
  handler: async (ctx, args) => {
    const talk = await findTalk(ctx, args.talkId, args.key);
    if (!talk) return [];
    const rows = await ctx.db
      .query("live")
      .withIndex("by_talkId", (q) => q.eq("talkId", talk._id))
      .take(MAX_CREW);
    return rows.filter((row) => row.text).map((row) => ({ crewId: row.crewId, text: row.text }));
  },
});

/** The printable record: what was said, who heard it, and each worker's own words. */
export const record = query({
  args: { talkId: v.string(), key: v.string() },
  handler: async (ctx, args) => {
    const talk = await findTalk(ctx, args.talkId, args.key);
    if (!talk) return null;
    const briefing = await ctx.db
      .query("briefings")
      .withIndex("by_talkId_and_language", (q) => q.eq("talkId", talk._id))
      .first();
    const crew = await crewOf(ctx, talk._id);
    return {
      title: talk.title,
      place: talk.place ?? null,
      code: talk.code,
      source: talk.source,
      rule: talk.rule,
      startedAt: talk._creationTime,
      expiresAt: talk.expiresAt,
      lines: briefing?.script.lines.map((line) => line.en) ?? [],
      questions: briefing?.script.questions.map((question) => question.en) ?? [],
      crew: await Promise.all(
        crew.map(async (member) => ({
          name: member.name,
          language: member.language,
          practice: member.practice,
          status: member.status,
          signedAt: member.signedAt ?? null,
          signedBy: member.signedBy ?? null,
          answers: (
            await ctx.db
              .query("answers")
              .withIndex("by_crewId", (q) => q.eq("crewId", member._id))
              .take(20)
          ).map(answerForSupervisor),
        })),
      ),
    };
  },
});

/** What someone sees after scanning the code, before they have joined. No names. */
export const lobby = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const talk = await talkByCode(ctx, args.code);
    if (!talk) return null;
    return {
      code: talk.code,
      source: talk.source,
      status: talk.status,
      scene: await sceneFor(ctx, talk.scene),
      languages: await languagesOf(ctx, talk),
    };
  },
});

export const remove = mutation({
  args: { talkId: v.string(), key: v.string() },
  handler: async (ctx, args) => {
    const talk = await requireTalk(ctx, args.talkId, args.key);
    await ctx.scheduler.runAfter(0, internal.talks.purge, { talkId: talk._id });
  },
});

export const expire = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db
      .query("talks")
      .withIndex("by_expiresAt", (q) => q.lt("expiresAt", Date.now()))
      .take(50);
    for (const talk of expired) {
      await ctx.scheduler.runAfter(0, internal.talks.purge, { talkId: talk._id });
    }
    return expired.length;
  },
});

/** Deletes a talk and everything recorded in it, files included. */
export const purge = internalMutation({
  args: { talkId: v.id("talks") },
  handler: async (ctx, { talkId }) => {
    const talk = await ctx.db.get("talks", talkId);
    if (!talk) return;
    const BATCH = 200;
    let more = false;
    const files: Id<"_storage">[] = [];
    for (const table of ["live", "answers", "crew", "renders"] as const) {
      const rows = await ctx.db
        .query(table)
        .withIndex("by_talkId", (q) => q.eq("talkId", talkId))
        .take(BATCH);
      more ||= rows.length === BATCH;
      for (const row of rows) {
        if ("file" in row && row.file) files.push(row.file);
        await ctx.db.delete(table, row._id);
      }
    }
    const briefings = await ctx.db
      .query("briefings")
      .withIndex("by_talkId_and_language", (q) => q.eq("talkId", talkId))
      .take(BATCH);
    for (const briefing of briefings) {
      if (briefing.media?.kind === "video") files.push(briefing.media.file);
      await ctx.db.delete("briefings", briefing._id);
    }
    if (talk.scene.kind === "photo") files.push(talk.scene.file);

    for (const file of new Set(files)) {
      if (await ctx.db.system.get("_storage", file)) await ctx.storage.delete(file);
    }
    if (more) await ctx.scheduler.runAfter(0, internal.talks.purge, { talkId });
    else await ctx.db.delete("talks", talkId);
  },
});
