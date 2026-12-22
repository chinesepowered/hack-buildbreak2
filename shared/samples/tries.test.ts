import { expect, it } from "vitest";
import { checkAnswer } from "../answerCheck";
import { sampleScript } from ".";
import { TRIES } from "./tries";

const all = Object.entries(TRIES).flatMap(([id, perLang]) =>
  Object.entries(perLang).flatMap(([lang, tries]) => tries.map((item) => ({ id, lang: lang as "en", ...item }))));

it.each(all)("the example “$said” gets the result it was picked for", ({ id, lang, said, passes }) => {
  const question = sampleScript("trench", lang).questions.find((item) => item.id === id)!;
  expect(checkAnswer(said, question, lang).passed).toBe(passes);
});
