import type { Script } from "../../shared/types";
import { language } from "../../shared/languages";

/** JSON the writer has to return. */
export type Written = {
  people: boolean;
  noticed: string[];
  title: string;
  lines: { id: string; text: string }[];
  questions: {
    id: string;
    text: string;
    covers: string;
    points: { id: string; en: string; accept: string[] }[];
    right: string;
    wrong: string;
  }[];
};

export type Translated = {
  title: string;
  lines: { id: string; text: string }[];
  questions: {
    id: string;
    text: string;
    points: { id: string; label: string; accept: string[] }[];
    right: string;
    wrong: string;
  }[];
};

export type BackTranslated = { items: { id: string; english: string }[] };

const text = { type: "string" };
const texts = { type: "array", items: text };
const list = (items: object) => ({ type: "array", items });
const object = (properties: Record<string, object>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const WRITTEN_SCHEMA = object({
  people: { type: "boolean" },
  noticed: texts,
  title: text,
  lines: list(object({ id: text, text })),
  questions: list(object({
    id: text, text, covers: text,
    points: list(object({ id: text, en: text, accept: texts })),
    right: text, wrong: text,
  })),
});
export const TRANSLATED_SCHEMA = object({
  title: text,
  lines: list(object({ id: text, text })),
  questions: list(object({
    id: text, text,
    points: list(object({ id: text, label: text, accept: texts })),
    right: text, wrong: text,
  })),
});
export const BACK_SCHEMA = object({ items: list(object({ id: text, english: text })) });

const PHRASES = `Rules for "accept": 10 to 25 short phrases a worker might really say, in lower case. An
answer covers the fact when it contains one of them. A star ends a word start, so "notif*" matches
notify and notified. A plus joins words that must both appear, so "get + out" matches "get everyone
out". Every phrase must prove the fact on its own: leave out anything that would also fit a wrong
answer. Write numbers both ways, "2 feet" and "two feet".`;

export const WRITER = `You write toolbox talks: the short safety talk a crew gets where the work happens,
before it starts. You get one photo of the spot and what the supervisor just said about it. Yuzu, a
calm and friendly capybara in a hard hat, will say your lines to workers on their phones.

What to say
- Use the hazards the supervisor named. Use their numbers exactly as they said them. Never add a
  measurement, a name, a rule or a regulation they didn't mention.
- 3 to 5 lines, each about one thing and at most 28 words. Short spoken sentences and everyday words.
  Say what to do, then why. No slogans, no greetings after the first line.
- The first line has the id "hello": Yuzu says who he is and what this is about.
- Give every other line a short id in lower case, such as "edge".
- "title" names the spot in at most 6 words.

Questions
- Exactly 2. Each checks the most important thing in one line, and "covers" is that line's id.
- Ask what to do, or what the limit is, in a way someone can answer out loud in one sentence. Never
  put the answer in the question.
- "points" are the 1 or 2 facts an answer has to include. "en" is the fact in at most 5 words.
- ${PHRASES}
- "right" is a natural answer with every fact. "wrong" is a believable answer that misses one.

The photo
- "people" is true if any person is visible, even partly.
- "noticed" lists hazards you can clearly see that the supervisor didn't mention, at most 3, in plain
  words. Leave it empty if you aren't sure. Never put these in the talk yourself.`;

export function writerRequest(words: string): string {
  return `What the supervisor said:\n"""${words}"""`;
}

export function translatorPrompt(lang: string): string {
  const { english, note } = language(lang);
  return `You translate a construction site safety talk from English into ${english} for the workers who
have to act on it.${note ? ` ${note}` : ""}

- Say it the way an experienced foreman who grew up with ${english} would say it to the crew. Short,
  spoken, clear. Don't translate word for word.
- Keep every instruction, number and unit. Don't soften, add or drop anything.
- Keep every id. "label" is the fact in at most 5 words.
- ${PHRASES} Write the phrases in ${english}, the way workers say them, including the English words
  crews mix in on US sites.
- "right" and "wrong" are the same two answers, as a worker would say them in ${english}.`;
}

/** The part of a script the translator needs. */
export function translatorRequest(script: Script): string {
  return JSON.stringify({
    title: script.title,
    lines: script.lines.map(({ id, text }) => ({ id, text })),
    questions: script.questions.map(({ id, text, points, right, wrong }) => ({
      id, text, points: points.map(({ id, en, accept }) => ({ id, fact: en, accept })), right, wrong,
    })),
  });
}

export const BACK_TRANSLATOR = `Translate each item into plain English as literally as you can while
keeping it readable. A safety supervisor will compare your English with what they approved, so never
correct, improve or guess at what was meant. If something is wrong or odd in the text, it has to show.`;

export function repairRequest(problems: string[]): string {
  return `Your JSON has problems when we run it through the real answer check:\n${problems.join("\n")}\n
Fix only what is needed, usually the "accept" phrases or the example answers, and return the whole
JSON again.`;
}

/** `title` is the talk's own title, for example "The trench by the east wall". */
export function scenePrompt(title: string): string {
  return `Keep image 1 exactly as it is: the same place, camera angle, objects, light and weather. This is
a real work site ("${title}") and everything dangerous in it has to stay visible. Add the character
from image 2 to the foreground, a little left of centre, seen from the chest up and facing the
camera with his mouth closed. He is Yuzu, a calm, friendly capybara with a white hard hat, a yellow
badge on it, a small yellow yuzu fruit on top, and an orange safety vest with reflective stripes.
Render him as a polished 3D animated film character, lit by this scene. No people. No text.`;
}

export const AVATAR_PROMPT = `The capybara talks to the viewer like a calm, experienced foreman explaining a
hazard to his crew. His mouth and jaw follow the speech. Natural blinks and small nods. The camera and
everything behind him stay completely still.`;
