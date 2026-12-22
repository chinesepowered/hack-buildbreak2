import type { SampleLang } from "../languages";
import type { Clip, Media, Script, Timeline } from "../types";
import { SAMPLES, type SampleId } from "./content";
import voices from "./voices.json" with { type: "json" };

export { SAMPLES, SAMPLE_IDS, REPLIES } from "./content";
export type { Sample, SampleId } from "./content";

type Voiced = { timeline: Timeline; mouth: string };
type Voices = {
  talks: Record<string, Record<string, Voiced>>;
  replies: Record<string, Record<string, { duration: number; mouth: string }>>;
};
const VOICES = voices as Voices;

export type ReplyId = "good" | "again" | "done" | "person";

/** Crews mix languages, so "two feet" counts from a Spanish speaker too. */
const withEnglish = (phrases: Record<SampleLang, string[]>, lang: SampleLang) =>
  lang === "en" ? phrases.en : [...phrases[lang], ...phrases.en];

export function sampleScript(id: SampleId, lang: SampleLang): Script {
  const sample = SAMPLES[id];
  return {
    language: lang,
    title: sample.title[lang],
    lines: sample.lines.map((line) => ({ id: line.id, text: line.text[lang], en: line.text.en })),
    questions: sample.questions.map((question) => ({
      id: question.id,
      covers: question.covers,
      text: question.text[lang],
      en: question.text.en,
      points: question.points.map((point) => ({
        id: point.id,
        label: point.label[lang],
        en: point.label.en,
        accept: withEnglish(point.accept, lang),
        ...(point.limit && { limit: point.limit }),
      })),
      ...(question.inOrder && { inOrder: true }),
      ...(question.refuse && { refuse: withEnglish(question.refuse, lang) }),
      right: question.right[lang],
      wrong: question.wrong[lang],
    })),
  };
}

export function samplePlayback(
  id: SampleId,
  lang: SampleLang,
): { timeline: Timeline; media: Extract<Media, { kind: "puppet" }> } {
  const { timeline, mouth } = VOICES.talks[id][lang];
  return { timeline, media: { kind: "puppet", audio: `/audio/${id}-${lang}.mp3`, mouth } };
}

/** Yuzu's short spoken reactions. Null for languages the built-in voices don't cover. */
export function replyClip(id: ReplyId, lang: string): Clip | null {
  const reply = VOICES.replies[lang]?.[id];
  return reply ? { audio: `/audio/reply-${id}-${lang}.mp3`, ...reply } : null;
}
