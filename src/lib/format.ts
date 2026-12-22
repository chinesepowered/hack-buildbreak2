import { ConvexError } from "convex/values";

const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "long" });
export const formatTime = (at: number) => time.format(at);
export const formatDate = (at: number) => date.format(at);

/** Our own messages reach people as written; anything unexpected gets a plain fallback. */
export function problem(error: unknown, fallback = "Something went wrong. Try again."): string {
  if (error instanceof ConvexError) {
    if (typeof error.data === "string") return error.data;
    if ((error.data as { kind?: string })?.kind === "RateLimited") return "That was a lot at once. Wait a minute and try again.";
  }
  return fallback;
}
