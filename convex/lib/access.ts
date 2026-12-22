import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { hashSecret } from "./secrets";

type Ctx = QueryCtx | MutationCtx;

/** The talk, if the caller holds its supervisor key. */
export async function findTalk(ctx: Ctx, talkId: string, key: string): Promise<Doc<"talks"> | null> {
  const id = ctx.db.normalizeId("talks", talkId);
  if (!id) return null;
  const [talk, keyHash] = await Promise.all([ctx.db.get("talks", id), hashSecret(key)]);
  return talk && keyHash && talk.keyHash === keyHash ? talk : null;
}

export async function requireTalk(ctx: Ctx, talkId: string, key: string): Promise<Doc<"talks">> {
  const talk = await findTalk(ctx, talkId, key);
  if (!talk) throw new ConvexError("This talk is gone, or this isn't its supervisor link.");
  return talk;
}

export async function findMember(ctx: Ctx, token: string): Promise<Doc<"crew"> | null> {
  const tokenHash = await hashSecret(token);
  if (!tokenHash) return null;
  return ctx.db
    .query("crew")
    .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
    .unique();
}

export async function requireMember(ctx: Ctx, token: string): Promise<Doc<"crew">> {
  const member = await findMember(ctx, token);
  if (!member) throw new ConvexError("This talk has ended. Ask your supervisor for the new link.");
  return member;
}

export async function findBriefing(
  ctx: Ctx,
  talkId: Id<"talks">,
  language: string,
): Promise<Doc<"briefings"> | null> {
  return ctx.db
    .query("briefings")
    .withIndex("by_talkId_and_language", (q) => q.eq("talkId", talkId).eq("language", language))
    .unique();
}

/** Scene and video files are private to our storage; this turns them into links a page can load. */
export async function sceneFor(ctx: Ctx, scene: Doc<"talks">["scene"]) {
  if (scene.kind === "drawn") return scene;
  return { kind: "photo" as const, url: (await ctx.storage.getUrl(scene.file)) ?? "" };
}
