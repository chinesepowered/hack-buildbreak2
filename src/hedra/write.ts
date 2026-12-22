import { language } from "../../shared/languages";
import { LIMITS, reviewScript } from "../../shared/review";
import type { Script } from "../../shared/types";
import { HedraProblem, type Ask, type Engine } from "./engine";
import { MODELS } from "./models";
import {
  BACK_SCHEMA, BACK_TRANSLATOR, repairRequest, TRANSLATED_SCHEMA, translatorPrompt, translatorRequest,
  WRITER, writerRequest, WRITTEN_SCHEMA, type BackTranslated, type Translated, type Written,
} from "./prompts";

export type Draft = {
  script: Script;
  /** Hazards visible in the photo that nobody mentioned. Suggestions only. */
  noticed: string[];
  tookMs: number;
};

/** Turns one photo and a few spoken sentences into a talk in English. */
export async function writeTalk(engine: Engine, photo: string, words: string): Promise<Draft> {
  const started = performance.now();
  const request: Ask = {
    task: { kind: "write" }, model: MODELS.writer, system: WRITER, user: writerRequest(words), photo, schema: WRITTEN_SCHEMA,
  };
  const { answer, script } = await askUntilItPasses<Written>(engine, request, (written) => {
    if (written.people) {
      throw new HedraProblem("There's a person in this photo. Take one with nobody in it, so nobody's face is used.");
    }
    return englishScript(written);
  });
  return { script, noticed: answer.noticed.slice(0, 3), tookMs: performance.now() - started };
}

export type Translation = {
  script: Script;
  /** What each line says when someone who never saw the original translates it back. */
  back: Record<string, string>;
  tookMs: number;
};

/** Translates an approved talk, then has the result translated back blind for the supervisor. */
export async function translateTalk(engine: Engine, english: Script, lang: string): Promise<Translation> {
  const started = performance.now();
  const { script } = await askUntilItPasses<Translated>(
    engine,
    {
      task: { kind: "translate", language: lang }, model: MODELS.translator,
      system: translatorPrompt(lang), user: translatorRequest(english), schema: TRANSLATED_SCHEMA,
    },
    (translated) => mergeTranslation(english, translated, lang),
  );
  const back = await translateBack(engine, script);
  return { script, back, tookMs: performance.now() - started };
}

export async function translateBack(engine: Engine, script: Script): Promise<Record<string, string>> {
  const items = [...script.lines, ...script.questions].map(({ id, text }) => ({ id, text }));
  const { items: english } = await engine.ask<BackTranslated>({
    task: { kind: "back", language: script.language }, model: MODELS.translator,
    system: BACK_TRANSLATOR, user: JSON.stringify(items), schema: BACK_SCHEMA,
  });
  return Object.fromEntries(english.map((item) => [item.id, item.english]));
}

/**
 * Every question comes with an answer that must pass and one that must fail. Both go through the
 * real sign-off rule, and if either lands on the wrong side the model gets one chance to fix it.
 * After that the supervisor sees what's wrong, and the talk can't go out until it's right.
 */
async function askUntilItPasses<T>(engine: Engine, request: Ask, build: (answer: T) => Script) {
  const answer = await engine.ask<T>(request);
  const script = build(answer);
  const problems = reviewScript(script);
  if (!problems.length) return { answer, script };
  const second = await engine.ask<T>({ ...request, repair: { answer, problems: repairRequest(problems) } });
  const fixed = build(second);
  return reviewScript(fixed).length <= problems.length ? { answer: second, script: fixed } : { answer, script };
}

function englishScript(written: Written): Script {
  return {
    language: "en",
    title: written.title.trim(),
    lines: written.lines.map(({ id, text }) => ({ id: slug(id), text: text.trim(), en: text.trim() })),
    questions: written.questions.map((question) => ({
      id: `q-${slug(question.id)}`,
      text: question.text.trim(),
      en: question.text.trim(),
      covers: slug(question.covers),
      points: question.points.map(({ id, en, limit, accept }) => ({
        id: slug(id), label: en, en, accept: phrases(accept), ...(limit !== "none" && { limit }),
      })),
      ...(question.inOrder && { inOrder: true }),
      refuse: phrases(question.refuse),
      right: question.right.trim(),
      wrong: question.wrong.trim(),
    })),
  };
}

export function mergeTranslation(english: Script, translated: Translated, lang: string): Script {
  const missing = () => new HedraProblem(`The ${language(lang).english} translation came back incomplete. Try again.`);
  const find = <T extends { id: string }>(items: T[], id: string): T => {
    const item = items.find((candidate) => candidate.id === id);
    if (!item) throw missing();
    return item;
  };
  return {
    language: lang,
    title: translated.title.trim(),
    lines: english.lines.map(({ id, text }) => ({ id, text: find(translated.lines, id).text.trim(), en: text })),
    questions: english.questions.map((question) => {
      const { text, points, refuse, right, wrong } = find(translated.questions, question.id);
      return {
        ...question,
        text: text.trim(),
        en: question.text,
        right: right.trim(),
        wrong: wrong.trim(),
        points: question.points.map((point) => {
          const { label, accept } = find(points, point.id);
          // Crews mix languages, so the English phrases count too.
          return { ...point, label, accept: phrases([...accept, ...point.accept]) };
        }),
        refuse: phrases([...refuse, ...(question.refuse ?? [])]),
      };
    }),
  };
}

const slug = (id: string) => id.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "line";
const phrases = (accept: string[]) => [...new Set(accept.map((phrase) => phrase.trim().toLowerCase()).filter((phrase) => phrase && phrase.length <= LIMITS.phrase))].slice(0, LIMITS.phrases);
