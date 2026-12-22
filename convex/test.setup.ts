import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob(["./**/*.ts", "!./**/*.test.ts", "!./test.setup.ts"]);

export function setup() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  return t;
}
export type Test = ReturnType<typeof setup>;

let made = 0;
export const newKey = () => `test-key-${String(++made).padStart(32, "0")}`;

/** A supervisor with the built-in trench talk open. */
export async function openTalk(t: Test, sample = "trench") {
  const key = newKey();
  const { talkId, code } = await t.mutation(api.talks.start, { key, sample });
  return { key, talkId, code };
}

export async function joinTalk(t: Test, code: string, language = "es", name = "Rosa") {
  const token = newKey();
  await t.mutation(api.crew.join, { code, token, name, language });
  return token;
}
