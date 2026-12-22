/** Types shared by the website, the Convex backend and the scripts. */

/** ISO 639-1 code, for example "es". */
export type Lang = string;

/** One fact a worker has to say out loud. */
export type Point = {
  id: string;
  /** What the worker sees, in their language. */
  label: string;
  /** What the supervisor sees. */
  en: string;
  /** Phrases that count. "+" joins terms that must all appear; "*" ends a prefix. */
  accept: string[];
};

export type Line = { id: string; text: string; en: string };

export type Question = {
  id: string;
  text: string;
  en: string;
  /** The line to replay when the answer misses something. */
  covers: string;
  points: Point[];
};

/** Where a line or question sits in the recording, in milliseconds. */
export type Cue = { id: string; start: number; end: number };

export type Word = { t: string; s: number; e: number };

export type Timeline = { duration: number; cues: Cue[]; words: Word[] };

/**
 * How the briefing plays.
 * - "video": a clip Hedra rendered.
 * - "puppet": our own drawing of Yuzu, moved by the audio. Used for previews and simulated runs.
 */
export type Media = { kind: "video"; url: string } | { kind: "puppet"; audio: string };

export type Briefing = {
  language: Lang;
  title: string;
  lines: Line[];
  questions: Question[];
  timeline: Timeline;
  media: Media;
};

/** What a worker's phone receives: the same briefing without the accepted answers. */
export type PublicQuestion = Omit<Question, "points"> & { points: Omit<Point, "accept">[] };
export type PublicBriefing = Omit<Briefing, "questions"> & { questions: PublicQuestion[] };

export type Span = { start: number; end: number };

export type CheckResult = {
  passed: boolean;
  hits: { point: string; spans: Span[] }[];
  missed: string[];
};
