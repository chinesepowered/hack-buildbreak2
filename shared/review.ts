import { checkAnswer } from "./answerCheck";
import { language } from "./languages";
import type { Script } from "./types";

/** How often a worker can miss the same question before the supervisor steps in. */
export const MAX_MISSES = 2;

/** The writer keeps to the same limits, so nothing it hands over is turned away here. */
export const LIMITS = { lines: 8, questions: 4, points: 3, phrases: 60, text: 420, phrase: 2000, title: 90 };

/**
 * Looks for reasons a written talk can't go out. The important one: each question comes with an
 * answer that has to pass and one that has to fail, and both are run through the real sign-off
 * rule. A question that fails its own test never reaches a worker.
 */
export function reviewScript(script: Script): string[] {
  const problems: string[] = [];
  const name = language(script.language).english;
  const say = (problem: string) => problems.push(`${name}: ${problem}`);

  if (!script.title.trim() || script.title.length > LIMITS.title) say("the title is missing or too long.");
  if (!script.lines.length || script.lines.length > LIMITS.lines) say(`write 1 to ${LIMITS.lines} lines.`);
  if (!script.questions.length || script.questions.length > LIMITS.questions) {
    say(`write 1 to ${LIMITS.questions} questions.`);
  }
  const ids = [...script.lines, ...script.questions].map((item) => item.id);
  if (new Set(ids).size !== ids.length) say("two lines share an id.");
  for (const item of [...script.lines, ...script.questions]) {
    if (!item.text.trim() || item.text.length > LIMITS.text) say(`"${item.id}" is empty or too long.`);
  }

  script.questions.forEach((question, i) => {
    const number = `question ${i + 1}`;
    if (!script.lines.some((line) => line.id === question.covers)) say(`${number} has no line to replay.`);
    if (!question.points.length || question.points.length > LIMITS.points) say(`${number} needs 1 to ${LIMITS.points} facts.`);
    for (const point of question.points) {
      if (!point.accept.length || point.accept.length > LIMITS.phrases || point.accept.some((p) => p.length > LIMITS.phrase)) {
        say(`${number} has a fact with no usable phrases.`);
      }
    }
    if (!checkAnswer(question.right, question, script.language).passed) {
      say(`${number} would turn away its own right answer, “${question.right}”.`);
    }
    if (checkAnswer(question.wrong, question, script.language).passed) {
      say(`${number} would accept a wrong answer, “${question.wrong}”.`);
    }
  });
  return problems;
}
