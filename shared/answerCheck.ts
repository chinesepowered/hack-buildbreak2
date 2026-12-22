import type { CheckResult, Lang, Point, Span } from "./types";

/**
 * Decides whether a spoken answer covers the facts it has to cover.
 *
 * This is deliberately not a language model. A sign-off is a safety record, so the rule has to be
 * one a supervisor can read, approve and defend: each fact has a list of phrases that count, and
 * the board shows which words matched. The same answer always gets the same result.
 */

type Token = {
  norm: string;
  start: number;
  end: number;
  /** True when punctuation separates this token from the one before it. */
  gap: boolean;
};

const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u;
const WORD = /[\p{L}\p{N}\p{M}]/u;
const APOSTROPHE = /['\u2019\u02bc]/u;
const JOINER = /[\s\-\u2010-\u2015/]/u;

/** Vietnamese tone marks change the word ("hai" is two, "hại" is harm), so they are kept. */
const KEEP_MARKS = new Set(["vi"]);

const NEGATORS: Record<string, string[]> = {
  en: ["not", "dont", "doesnt", "didnt", "wont", "wouldnt", "cant", "cannot", "never", "without"],
  es: ["no", "nunca", "sin", "jamas"],
  pt: ["nao", "nunca", "sem", "jamais"],
  fr: ["ne", "pas", "jamais", "sans"],
  it: ["non", "mai", "senza"],
  de: ["nicht", "nie", "kein", "keine", "ohne"],
  ro: ["nu", "niciodata", "fara"],
  ru: ["не", "никогда", "без"],
  tr: ["degil", "asla"],
  vi: ["không", "đừng", "chưa", "chẳng"],
  zh: ["不", "没", "别", "勿", "未"],
  yue: ["唔", "冇", "未", "咪", "不", "别"],
  ja: ["ない"],
};

function normalize(raw: string, lang: Lang): string {
  let text = raw.normalize("NFKC").toLowerCase().replace(/['\u2019\u02bc]/gu, "");
  if (!KEEP_MARKS.has(lang)) text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return text.normalize("NFC");
}

export function tokenize(text: string, lang: Lang): Token[] {
  const tokens: Token[] = [];
  let gap = false;
  let start = -1;

  const flush = (end: number) => {
    if (start < 0) return;
    const norm = normalize(text.slice(start, end), lang);
    if (norm) {
      tokens.push({ norm, start, end, gap });
      gap = false;
    }
    start = -1;
  };

  for (let i = 0; i < text.length; ) {
    const char = String.fromCodePoint(text.codePointAt(i)!);
    const next = i + char.length;
    if (CJK.test(char)) {
      flush(i);
      tokens.push({ norm: normalize(char, lang), start: i, end: next, gap });
      gap = false;
    } else if (WORD.test(char) || (APOSTROPHE.test(char) && start >= 0 && WORD.test(text[next] ?? ""))) {
      if (start < 0) start = i;
    } else if (/[.,]/.test(char) && /\d/.test(text[i - 1] ?? "") && /\d/.test(text[next] ?? "")) {
      // A decimal point: keep "2.5" as one token so it never reads as "2" or "5".
    } else {
      flush(i);
      if (!JOINER.test(char)) gap = true;
    }
    i = next;
  }
  flush(text.length);
  return tokens;
}

function sameToken(said: string, wanted: string): boolean {
  return wanted.endsWith("*") ? said.startsWith(wanted.slice(0, -1)) : said === wanted;
}

type Term = { tokens: string[]; negative: boolean };

function parseTerm(term: string, lang: Lang, negators: Set<string>): Term {
  const wildcard = term.trim().endsWith("*");
  const tokens = tokenize(term, lang).map((token) => token.norm);
  if (wildcard && tokens.length) tokens[tokens.length - 1] += "*";
  return { tokens, negative: negators.has(tokens[0] ?? "") };
}

/** Finds a phrase that was actually asserted: "I get out", but not "I don't get out". */
function findTerm(said: Token[], term: Term, negators: Set<string>): Span | null {
  if (!term.tokens.length) return null;
  for (let i = 0; i + term.tokens.length <= said.length; i++) {
    const matches = term.tokens.every(
      (wanted, j) => sameToken(said[i + j].norm, wanted) && (j === 0 || !said[i + j].gap),
    );
    if (!matches) continue;
    if (!term.negative && isNegated(said, i, negators)) continue;
    return { start: said[i].start, end: said[i + term.tokens.length - 1].end };
  }
  return null;
}

function isNegated(said: Token[], index: number, negators: Set<string>): boolean {
  for (let back = 0; back < 2; back++) {
    if (said[index - back]?.gap) return false;
    const previous = said[index - back - 1];
    if (!previous) return false;
    if (negators.has(previous.norm)) return true;
  }
  return false;
}

export function checkAnswer(transcript: string, points: Point[], lang: Lang): CheckResult {
  const said = tokenize(transcript, lang);
  const negators = new Set(
    [...(NEGATORS[lang] ?? []), ...NEGATORS.en].map((word) => normalize(word, lang)),
  );

  const hits: CheckResult["hits"] = [];
  const missed: string[] = [];
  for (const point of points) {
    let spans: Span[] | null = null;
    for (const alternative of point.accept) {
      const found = alternative
        .split("+")
        .map((term) => findTerm(said, parseTerm(term, lang, negators), negators));
      if (found.length && found.every((span) => span !== null)) {
        spans = found as Span[];
        break;
      }
    }
    if (spans) hits.push({ point: point.id, spans });
    else missed.push(point.id);
  }
  return { passed: points.length > 0 && missed.length === 0, hits, missed };
}
