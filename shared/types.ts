/** Types shared by the website, the Convex backend and the scripts. */

/** ISO 639-1 code, for example "es". */
export type Lang = string;

/** One fact a worker has to say out loud. */
export type Point = {
  id: string;
  /** In the worker's language. */
  label: string;
  /** In English, for the supervisor. */
  en: string;
  /**
   * Phrases that count. "|" separates words that will do as well as each other, "+" joins words that
   * must follow each other in the same thought, and "*" ends a word start:
   * "tell|call + supervisor|boss", "report*".
   */
  accept: string[];
  /** For an amount: the least or the most it can be. "Less than two feet" isn't "at least two feet". */
  limit?: "min" | "max";
};

export type Line = { id: string; text: string; en: string };

export type Question = {
  id: string;
  text: string;
  en: string;
  /** The line to replay when the answer misses something. */
  covers: string;
  points: Point[];
  /** The facts have to come in this order: get out first, then tell someone. */
  inOrder?: boolean;
  /** Phrases that rule an answer out, whatever else it says: "keep working". */
  refuse?: string[];
  /** An answer that has to pass, and one that has to fail. Checked before a talk can go out. */
  right: string;
  wrong: string;
};

/** The written half of a briefing, before anyone has spoken it. */
export type Script = { language: Lang; title: string; lines: Line[]; questions: Question[] };

/** A spoken word: characters [a, b) of the cue's text, from s to e milliseconds. */
export type Word = { a: number; b: number; s: number; e: number };

/** Where a line or question sits in the recording, in milliseconds. */
export type Cue = { id: string; start: number; end: number; words: Word[] };

export type Timeline = { duration: number; cues: Cue[] };

/** Yuzu's mouth, one digit (0 closed, 9 wide open) per frame. */
export const MOUTH_FPS = 25;

/**
 * How the briefing plays.
 * - "video": a clip Hedra Avatar rendered.
 * - "puppet": our own drawing of Yuzu, moved by the recording. Built-in talks and simulated runs.
 */
export type Media =
  | { kind: "video"; url: string }
  | { kind: "puppet"; audio: string; mouth: string };

export type Clip = { audio: string; mouth: string; duration: number };

/** What a worker's phone receives: the questions, but nothing that gives the answers away. */
export type PublicQuestion = { id: string; text: string; en: string; covers: string; facts: number };
export type PublicBriefing = {
  language: Lang;
  title: string;
  lines: Line[];
  questions: PublicQuestion[];
  timeline: Timeline;
  media: Media;
};

export type Span = { start: number; end: number };

/** Why a fact didn't count: never said, said with a no, only a maybe, the wrong side of a limit, or too late. */
export type Why = "unsaid" | "denied" | "maybe" | "limit" | "order";

export type CheckResult = {
  passed: boolean;
  hits: { point: string; spans: Span[] }[];
  /** `spans` is what came close, if anything did. */
  missed: { point: string; why: Why; spans: Span[] }[];
  /** Words that rule the answer out on their own. */
  ruledOut: Span[];
};
