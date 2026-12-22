import { ConvexError, v } from "convex/values";
import { LANGUAGES, isSampleLang } from "../shared/languages";
import { reviewScript } from "../shared/review";
import { SAMPLES, sampleScript } from "../shared/samples";
import { mutation } from "./_generated/server";
import { requireTalk } from "./lib/access";
import { script } from "./schema";
import { createTalk } from "./talks";

/** The prepared talk that a simulated run always produces. */
export const SIMULATED_TALK = "trench";

/** Opens an empty draft, so the supervisor can use the microphone before there is a talk. */
export const open = mutation({
  args: { key: v.string(), source: v.union(v.literal("hedra"), v.literal("simulated")) },
  handler: async (ctx, args) =>
    createTalk(ctx, args.key, {
      title: "Untitled talk",
      source: args.source,
      status: "draft",
      scene: { kind: "drawn", id: SIMULATED_TALK },
      languages: [],
    }),
});

export const photoUploadUrl = mutation({
  args: { talkId: v.string(), key: v.string() },
  handler: async (ctx, args) => {
    await requireTalk(ctx, args.talkId, args.key);
    return ctx.storage.generateUploadUrl();
  },
});

/** The supervisor has read the script and approved it. Nothing gets recorded before this. */
export const approve = mutation({
  args: {
    talkId: v.string(),
    key: v.string(),
    place: v.optional(v.string()),
    scripts: v.array(script),
  },
  handler: async (ctx, args) => {
    const talk = await requireTalk(ctx, args.talkId, args.key);
    if (talk.source === "sample") throw new ConvexError("Built-in talks can't be changed.");
    const already = await ctx.db
      .query("briefings")
      .withIndex("by_talkId_and_language", (q) => q.eq("talkId", talk._id))
      .first();
    if (already) throw new ConvexError("This talk is already approved.");

    const languages = [...new Set(args.scripts.map((item) => item.language))];
    if (!languages.length || languages.length !== args.scripts.length || languages.length > 6) {
      throw new ConvexError("Pick one to six languages.");
    }
    if (languages.some((code) => !LANGUAGES.some((language) => language.code === code))) {
      throw new ConvexError("One of those languages isn't supported.");
    }

    // A simulated run can only ever carry the prepared example, whatever the browser sends.
    const scripts =
      talk.source === "simulated"
        ? languages.filter(isSampleLang).map((code) => sampleScript(SIMULATED_TALK, code))
        : args.scripts;
    const problems = scripts.flatMap(reviewScript);
    if (problems.length) throw new ConvexError(problems.slice(0, 4).join("\n"));

    const english = scripts.find((item) => item.language === "en") ?? scripts[0];
    for (const item of scripts) {
      await ctx.db.insert("briefings", { talkId: talk._id, language: item.language, script: item });
    }
    await ctx.db.patch("talks", talk._id, {
      title: talk.source === "simulated" ? SAMPLES[SIMULATED_TALK].title.en : english.title,
      place: (talk.source === "simulated" ? SAMPLES[SIMULATED_TALK].place : args.place)?.trim().slice(0, 60),
      languages: scripts.map((item) => item.language),
    });
  },
});
