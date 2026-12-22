import { describe, expect, it } from "vitest";
import { checkAnswer, tokenize } from "./answerCheck";
import { SAMPLES } from "./samples/content";
import type { SampleLang } from "./languages";
import type { Point } from "./types";

/** The accepted phrases a worker is checked against: their own language plus English. */
function points(sample: string, question: string, lang: SampleLang): Point[] {
  const found = SAMPLES[sample].questions.find((q) => q.id === question)!;
  return found.points.map((p) => ({
    id: p.id,
    label: p.label[lang],
    en: p.label.en,
    accept: lang === "en" ? p.accept.en : [...p.accept[lang], ...p.accept.en],
  }));
}
const missed = (sample: string, question: string, lang: SampleLang, said: string) =>
  checkAnswer(said, points(sample, question, lang), lang).missed;

describe("answers that should pass", () => {
  it.each([
    ["trench", "how-far", "en", "Uh, at least two feet from the edge."],
    ["trench", "how-far", "en", "2 ft."],
    ["trench", "how-far", "es", "A dos pies del borde, mínimo."],
    ["trench", "how-far", "es", "Como sesenta centímetros."],
    ["trench", "how-far", "es", "Two feet, patrón."],
    ["trench", "how-far", "pt", "Pelo menos dois pés da borda."],
    ["trench", "how-far", "vi", "Ít nhất hai feet."],
    ["trench", "how-far", "vi", "Khoảng 60 phân."],
    ["trench", "how-far", "zh", "至少两英尺。"],
    ["trench", "how-far", "zh", "离边上60厘米。"],
    ["trench", "see-crack", "en", "I get out right away and then I tell the foreman."],
    ["trench", "see-crack", "en", "No, I'm not staying there. I climb out, then call my supervisor."],
    ["trench", "see-crack", "es", "Primero salgo, y después le aviso al supervisor."],
    ["trench", "see-crack", "es", "Me salgo y le digo al mayordomo."],
    ["trench", "see-crack", "pt", "Eu saio primeiro e depois aviso o encarregado."],
    ["trench", "see-crack", "vi", "Tôi ra ngoài trước, rồi báo cho giám sát."],
    ["trench", "see-crack", "zh", "先出来，然后告诉主管。"],
    ["ladder", "how-high", "en", "Three feet above the landing."],
    ["ladder", "how-high", "es", "Tres pies, para poder agarrarse."],
    ["ladder", "how-high", "pt", "Uns noventa centímetros."],
    ["ladder", "how-high", "vi", "Ba feet."],
    ["ladder", "how-high", "zh", "三英尺。"],
    ["ladder", "broken-rung", "en", "I don't use it. I put a tag on it and tell my boss."],
    ["ladder", "broken-rung", "es", "No la uso, le pongo una etiqueta y aviso."],
    ["ladder", "broken-rung", "pt", "Não uso a escada e aviso o supervisor."],
    ["ladder", "broken-rung", "vi", "Không dùng thang đó và báo cho giám sát."],
    ["ladder", "broken-rung", "zh", "不要用，告诉主管。"],
  ] as [string, string, SampleLang, string][])("%s / %s (%s): %s", (sample, question, lang, said) => {
    expect(missed(sample, question, lang, said)).toEqual([]);
  });
});

describe("answers that should not pass", () => {
  it.each([
    // The dangerous one: it sounds right, but the worker is still standing in the trench.
    ["trench", "see-crack", "en", "I tell my supervisor.", ["get-out"]],
    ["trench", "see-crack", "es", "Le aviso a mi supervisor.", ["get-out"]],
    ["trench", "see-crack", "pt", "Eu aviso o supervisor.", ["get-out"]],
    ["trench", "see-crack", "vi", "Tôi báo cho giám sát.", ["get-out"]],
    ["trench", "see-crack", "zh", "我告诉主管。", ["get-out"]],
    ["trench", "see-crack", "en", "I get out of there.", ["tell"]],
    ["trench", "see-crack", "en", "I keep working.", ["get-out", "tell"]],
    ["trench", "how-far", "en", "Maybe one foot.", ["two-feet"]],
    ["trench", "how-far", "en", "Twenty feet.", ["two-feet"]],
    ["trench", "how-far", "en", "2.5 inches.", ["two-feet"]],
    ["trench", "how-far", "es", "Un pie.", ["two-feet"]],
    ["trench", "how-far", "vi", "Một feet.", ["two-feet"]],
    ["trench", "how-far", "zh", "一英尺。", ["two-feet"]],
    ["ladder", "broken-rung", "en", "I use it carefully and tell my boss.", ["dont-use"]],
    ["ladder", "broken-rung", "es", "La uso con cuidado.", ["dont-use", "tag-tell"]],
    ["ladder", "broken-rung", "en", "", ["dont-use", "tag-tell"]],
  ] as [string, string, SampleLang, string, string[]][])(
    "%s / %s (%s): %s",
    (sample, question, lang, said, expected) => {
      expect(missed(sample, question, lang, said)).toEqual(expected);
    },
  );
});

describe("saying the opposite does not count", () => {
  it.each([
    ["en", "I don't get out, I tell my supervisor."],
    ["en", "I would never get out. I call the foreman."],
    ["es", "No salgo, le aviso al supervisor."],
    ["pt", "Não saio, aviso o supervisor."],
    ["vi", "Tôi không ra ngoài, tôi báo cho giám sát."],
    ["zh", "我不出来，告诉主管。"],
  ] as [SampleLang, string][])("%s: %s", (lang, said) => {
    expect(missed("trench", "see-crack", lang, said)).toEqual(["get-out"]);
  });

  it("does not let a comma turn a yes into a no", () => {
    expect(missed("trench", "see-crack", "en", "No, get out, then tell the boss.")).toEqual([]);
    expect(missed("trench", "see-crack", "es", "No, salgo primero y le aviso al jefe.")).toEqual([]);
  });
});

describe("tokens", () => {
  it("keeps Vietnamese tones, because they change the word", () => {
    expect(tokenize("hại", "vi")[0].norm).not.toBe(tokenize("hai", "vi")[0].norm);
  });
  it("reports where the match is in the original text", () => {
    const said = "Bueno, primero salgo y aviso.";
    const result = checkAnswer(said, points("trench", "see-crack", "es"), "es");
    const span = result.hits.find((hit) => hit.point === "get-out")!.spans[0];
    expect(said.slice(span.start, span.end)).toBe("salgo");
  });
  it("splits Chinese into characters and keeps decimals together", () => {
    expect(tokenize("先出来", "zh").map((t) => t.norm)).toEqual(["先", "出", "来"]);
    expect(tokenize("2.5 feet", "en").map((t) => t.norm)).toEqual(["2.5", "feet"]);
  });
});
