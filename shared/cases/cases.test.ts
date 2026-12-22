import { expect, it } from "vitest";
import { checkAnswer } from "../answerCheck";
import { JUDGED_LANGUAGES } from "../answerWords";
import { LANGUAGES } from "../languages";
import { CASES, questionOf } from ".";

it.each(CASES)("$expect in $lang: $said", ({ expect: wanted, said, lang, talk, question }) => {
  const result = checkAnswer(said, questionOf({ lang, talk, question }), lang);
  expect(result.passed ? "pass" : "refuse", JSON.stringify(result)).toBe(wanted);
});

it("has word lists and test answers for every language we offer", () => {
  for (const { code } of LANGUAGES) {
    expect(JUDGED_LANGUAGES).toContain(code);
    for (const wanted of ["pass", "refuse"]) {
      expect(CASES.some((item) => item.lang === code && item.expect === wanted), `${wanted} in ${code}`).toBe(true);
    }
  }
});
