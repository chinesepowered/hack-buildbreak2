import { isSampleLang, type SampleLang } from "../../shared/languages";
import { sampleScript } from "../../shared/samples";
import type { Engine } from "./engine";
import type { BackTranslated, Translated, Written } from "./prompts";

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The same steps with nobody on the other end. It always returns the prepared trench talk: a
 * visitor's photo and words are never read, and no request leaves the page.
 */
export const simulated: Engine = {
  source: "simulated",

  async ask<T>({ task }: Parameters<Engine["ask"]>[0]) {
    if (task.kind === "write") {
      await pause(2600);
      return written() as T;
    }
    if (!isSampleLang(task.language)) throw new Error("The simulated run only has the prepared languages.");
    if (task.kind === "translate") {
      await pause(1100 + Math.random() * 900);
      return translated(task.language) as T;
    }
    await pause(700 + Math.random() * 500);
    return { items: Object.entries(LITERAL[task.language]).map(([id, english]) => ({ id, english })) } satisfies BackTranslated as T;
  },

  upload: async () => ({ source: "url", url: "simulated:" }),
  submit: async ({ once }) => `simulated-${once}`,
  // Our server marks simulated jobs as finished. There is no file to fetch.
  finished: async () => ({ ref: { source: "url", url: "simulated:" }, url: null }),
};

function written(): Written {
  const { title, lines, questions } = sampleScript("trench", "en");
  return {
    people: false,
    noticed: ["The ladder is the only way out of the trench."],
    title,
    lines: lines.map(({ id, text }) => ({ id, text })),
    questions: questions.map(({ id, text, covers, points, inOrder = false, refuse = [], right, wrong }) => ({
      id, text, covers, inOrder, refuse, right, wrong,
      points: points.map(({ id, en, limit, accept }) => ({ id, en, limit: limit ?? "none", accept })),
    })),
  };
}

function translated(lang: SampleLang): Translated {
  const { title, lines, questions } = sampleScript("trench", lang);
  return {
    title,
    lines: lines.map(({ id, text }) => ({ id, text })),
    questions: questions.map(({ id, text, points, refuse = [], right, wrong }) => ({
      id: `q-${id}`, text, refuse, right, wrong, points: points.map(({ id, label, accept }) => ({ id, label, accept })),
    })),
  };
}

/** What the prepared translations literally say, written by hand for the review step. */
const LITERAL: Record<SampleLang, Record<string, string>> = {
  en: {},
  es: {
    hello: "Hello, I'm Yuzu. One minute about today's trench.",
    edge: "Do you see that pile of dirt? Keep the dirt and the tools at least two feet from the edge, or they can fall on top of you.",
    check: "Nobody goes in until the competent person inspects the trench today. If it rains, it is inspected again.",
    out: "Stay near the ladder. If you see a crack or dirt falling, first get out. Afterwards tell your supervisor.",
    "q-how-far": "Now you. At what distance from the edge do we leave the dirt?",
    "q-see-crack": "You are in the trench and you see a crack in the wall. What do you do?",
  },
  pt: {
    hello: "Hi, I'm Yuzu. One minute about today's trench.",
    edge: "Are you seeing that heap of dirt? Keep the dirt and the tools at least two feet from the edge, about sixty centimeters, or they can fall on top of you.",
    check: "Nobody goes in until the competent person inspects the trench today. If it rains, it has to be inspected again.",
    out: "Stay near the ladder. If you see a crack or dirt falling, first get out. Then let your supervisor know.",
    "q-how-far": "Now it's your turn. At what distance from the edge do we leave the dirt?",
    "q-see-crack": "You are in the trench and see a crack in the wall. What do you do?",
  },
  vi: {
    hello: "Hello, I'm Yuzu. One minute about today's trench.",
    edge: "Do you see that pile of dirt? Leave dirt and tools at least two feet from the trench edge, about sixty centimeters, otherwise they can fall and hit you.",
    check: "Nobody may go down until the authorized person checks the trench today. After it rains, it must be checked again.",
    out: "Stay near the ladder. If you see a crack or falling dirt, get outside first. After that, report to the supervisor.",
    "q-how-far": "Your turn. How far from the trench edge do we leave the dirt?",
    "q-see-crack": "You are down in the trench and see a crack in the wall. What do you do?",
  },
  zh: {
    hello: "Hello everyone, I'm Yuzu. One minute to go over today's trench.",
    edge: "See that pile of soil? Soil and tools have to be at least two feet from the edge of the trench, about sixty centimeters, or they will fall and hit you.",
    check: "Before the person responsible for checking has looked at it today, nobody may go down. After rain, check it once more.",
    out: "Stay near the ladder. If you see a crack or falling soil, come out first, then tell the supervisor.",
    "q-how-far": "Your turn. How far does the soil have to be from the edge of the trench?",
    "q-see-crack": "You are in the trench and see a crack in the trench wall. What do you do?",
  },
};
