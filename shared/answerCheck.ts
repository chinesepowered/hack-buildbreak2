import { wordsFor, type Words } from "./answerWords";
import type { CheckResult, Lang, Point, Question, Span, Why } from "./types";

/**
 * Decides whether a spoken answer covers the facts it has to cover. The whole rule in plain words:
 *
 * 1. Every fact has a list of phrases that count. The answer needs one for each fact.
 * 2. Saying no to a fact doesn't count, and neither does a maybe. "I don't have to get out", "get out
 *    or tell him" and "I tell him if he's around" aren't promises.
 * 3. Amounts are compared as numbers, and a limit only works one way. "Less than two feet", "one or
 *    two feet" and "two feet, but one will do" aren't "at least two feet". "Never less than two
 *    feet" is.
 * 4. Where the talk says the order matters, the facts have to come in that order, and nothing else
 *    may come before them. "I lay this pipe, then I get out" isn't getting out first.
 * 5. A correction replaces what was said before it. "Two feet. No, one foot."
 * 6. A question can have phrases that rule an answer out, whatever else it says.
 *
 * This is deliberately not a language model. A sign-off is a safety record, so the rule has to be
 * one a supervisor can read, approve and defend, and the same answer always gets the same result.
 */
export function checkAnswer(
  transcript: string,
  question: Pick<Question, "points" | "inOrder" | "refuse">,
  lang: Lang,
): CheckResult {
  const answer = listen(transcript, lang);
  const found = question.points.map((point) => findFact(answer, point));
  // "I don't call him until I'm out" does promise the call, once the other fact is done.
  found.forEach((matches, i) => matches.forEach((match) => {
    const [from, to] = answer.postponed(startOf(match)) ?? [0, 0];
    const waits = found.some((others, j) => j !== i && others.some((other) => other.why === null && startOf(other) >= from && startOf(other) < to));
    if (match.why === "denied" && waits) match.why = null;
  }));
  // "I get out, and if the boss is around I tell him" doesn't promise to tell anyone.
  const sure = found.map((matches) => matches.filter((match) => match.why === null).map((match): Range => [startOf(match), endOf(match)]));
  found.forEach((matches, i) => matches.forEach((match) => {
    const others = sure.filter((_, j) => j !== i).flat();
    if (match.why !== null) return;
    const [start, end] = [startOf(match), endOf(match)];
    // "Maybe two feet" is a careful right answer. "Maybe I tell him" isn't a promise.
    if (match.amount ? answer.hasCondition(start, end) : answer.isHedged(start, end) || answer.hasCondition(start, end, others)) match.why = "maybe";
  }));
  const actions = found.flat().filter((match) => match.why === null).map(startOf);
  const when = (match: Match) => answer.when(startOf(match), endOf(match), actions);

  const chosen: (Match | undefined)[] = [];
  const missed: CheckResult["missed"] = [];
  // Backwards, so "I tell him, get out, and tell him again" can still use the second "tell him".
  let before = Infinity;
  for (let i = question.points.length - 1; i >= 0; i--) {
    const counts = found[i].filter((match) => match.why === null);
    const inTime = counts.filter((match) => when(match) < before && (i > 0 || !answer.comesSecond(startOf(match), counts.map(startOf))))
      .sort((a, b) => when(b) - when(a));
    const best = question.inOrder ? inTime[0] : counts[0];
    chosen[i] = best;
    if (best) {
      if (question.inOrder) before = when(best);
    } else {
      const near = counts[0] ?? found[i].find((match) => match.why === "limit") ?? found[i][0];
      missed.unshift({
        point: question.points[i].id,
        why: near ? (near.why ?? "order") : "unsaid",
        spans: near ? answer.spans(near) : [],
      });
    }
  }

  const hits: CheckResult["hits"] = [];
  const said = chosen.filter((match) => match !== undefined);
  question.points.forEach(({ id: point }, i) => {
    const match = chosen[i];
    if (!match) return;
    // "Get out, or tell him first?" is a choice between two facts, not both of them.
    const guessed = said.some((other) => other !== match && answer.isChoice(endOf(other), startOf(match)));
    if (guessed) missed.push({ point, why: "maybe", spans: answer.spans(match) });
    else hits.push({ point, spans: answer.spans(match) });
  });

  const ruledOut = (question.refuse ?? [])
    .flatMap((phrase) => findPhrase(answer, parsePhrase(phrase, lang), true))
    .filter((match) => match.why === null)
    .flatMap((match) => answer.spans(match));
  return { passed: hits.length > 0 && !missed.length && !ruledOut.length, hits, missed, ruledOut };
}

/** Some of the answer's words that match a phrase. `why` is null when they count. */
type Range = [from: number, to: number];
type Match = { parts: Range[]; why: Exclude<Why, "unsaid" | "order"> | null; amount?: true };
const startOf = (match: Match) => match.parts[0][0];
const endOf = (match: Match) => match.parts[match.parts.length - 1][1];

function findFact(answer: Answer, point: Point): Match[] {
  const phrases = point.accept.map((phrase) => parsePhrase(phrase, answer.lang));
  const amounts = phrases.flatMap((phrase) => (phrase.amount ? [phrase.amount] : []));
  return [
    ...phrases.filter((phrase) => !phrase.amount).flatMap((phrase) => findPhrase(answer, phrase)),
    ...findAmounts(answer, amounts, point.limit),
  ]
    .sort((a, b) => startOf(a) - startOf(b))
    // "Báo cho giám sát" is one action, even if "cho giám sát" would count on its own.
    .filter((match, i, all) => !all.slice(0, i).some((earlier) => startOf(match) < endOf(earlier)));
}

// ---------------------------------------------------------------------------------------------
// Phrases

type Amount = { value: number; unit: string[] };
/** Terms that follow each other, each a choice of phrases, each a row of words. "^" only counts where a thought starts. */
type Phrase = { terms: string[][][]; opens: boolean; amount?: Amount };

const phraseCache = new Map<string, Phrase>();

function parsePhrase(phrase: string, lang: Lang): Phrase {
  const key = `${lang} ${phrase}`;
  const known = phraseCache.get(key);
  if (known) return known;
  const terms = phrase.split("+").map((term) => term.split("|").map((words) => wantedWords(words, lang)).filter((words) => words.length));
  const parsed: Phrase = { terms: terms.every((term) => term.length) ? terms : [], opens: phrase.startsWith("^") };
  // "two feet": a number with something to count behind it.
  if (parsed.terms.length === 1 && parsed.terms[0].length === 1) {
    const [words] = parsed.terms[0];
    const number = readNumber(words.map((norm) => ({ norm, gap: 0 })), 0, dictionary(lang));
    if (number && number.next < words.length) parsed.amount = { value: number.value, unit: words.slice(number.next) };
  }
  if (phraseCache.size > 5000) phraseCache.clear();
  phraseCache.set(key, parsed);
  return parsed;
}

function wantedWords(text: string, lang: Lang): string[] {
  return text.trim().split(/\s+/).flatMap((word) => {
    const tokens = tokenize(word, lang).map((token) => token.norm);
    if (word.endsWith("*") && tokens.length) tokens[tokens.length - 1] += "*";
    return tokens;
  });
}

function findPhrase(answer: Answer, phrase: Phrase, ruling = false): Match[] {
  const matches: Match[] = [];
  for (let i = 0; i < answer.said.length; i++) {
    if (phrase.opens && answer.thoughtStart(i) !== i) continue;
    const parts: [number, number][] = [];
    const limit = answer.thoughtEnd(i + 1);
    for (const term of phrase.terms) {
      const next = parts.length ? answer.nextWords(parts[parts.length - 1][1], limit, term) : answer.nextWords(i, i + 1, term);
      if (!next) break;
      parts.push(next);
    }
    if (!parts.length || parts.length < phrase.terms.length) continue;
    // "Stop. Don't climb it": the words closest to each other belong together.
    if (parts.length > 1 && answer.nextWords(i + 1, parts[1][0], phrase.terms[0])) continue;
    const last = parts[parts.length - 1];
    const saysNoItself = parts.some(([a, b]) => answer.has(["no", "noAfter", "noNo", "notNo"], a, b));
    const denied = (!saysNoItself && answer.isDenied(i, last[0], last[1], ruling)) || answer.isTakenBack(i);
    matches.push({ parts, why: denied ? "denied" : answer.isMaybe(i) ? "maybe" : null });
  }
  return matches;
}

// ---------------------------------------------------------------------------------------------
// Amounts

function findAmounts(answer: Answer, amounts: Amount[], limit: Point["limit"]): Match[] {
  if (!amounts.length) return [];
  const { said, words } = answer;
  const units = [...new Map(amounts.map(({ unit }) => [unit.join(" "), unit])).values()].sort((a, b) => b.length - a.length);
  const names = units.map((unit) => ({ unit, rows: [unit, ...singulars(unit, answer.lang)] }));
  /** Which of our units is named at `at`, and where its name ends. */
  const unitAt = (at: number) => {
    for (const { unit, rows } of names) {
      const end = answer.wordsAt(at, rows);
      if (end !== null) return { unit, end };
    }
    return undefined;
  };
  const wanted = (unit: string[]) => amounts.filter((amount) => amount.unit.join(" ") === unit.join(" ")).map((amount) => amount.value);
  const isSafe = (value: number, unit: string[]) =>
    limit === "min" ? value >= Math.min(...wanted(unit)) : limit === "max" ? value <= Math.max(...wanted(unit)) : wanted(unit).includes(value);

  /** Every number in the answer, with the unit it counts if that is one of ours. */
  const groups = readNumbers(said, words).map(({ values, start, end }) => {
    const behind = end < said.length && !said[end].gap ? unitAt(end) : undefined;
    if (behind) return { values, start, end: behind.end, unit: behind.unit };
    // "Фута два" is about two feet.
    const ahead = words.unitFirst && !said[start].gap ? units.find((unit) => start >= unit.length && answer.wordsAt(start - unit.length, [unit]) !== null) : undefined;
    return { values, start: ahead ? start - ahead.length : start, end, unit: ahead };
  });
  type Group = (typeof groups)[number];

  /** "Two feet OR three", "one OR two feet": a number without a unit that belongs to the one next to it. */
  const joined = (a: Group, b: Group) =>
    b.start - a.end <= 3 && b.start > a.end && words.or.has(said[b.start - 1].norm) && !said.slice(a.end + 1, b.start + 1).some((token) => token.gap);
  /** A smaller amount, said as if it were fine too: "but ONE will do". */
  const disagrees = (other: Group, accepted: Group) => {
    const unit = other.unit ??
      (joined(other, accepted) || joined(accepted, other) || answer.isEnough(other.end) ? accepted.unit : undefined);
    return unit !== undefined && !other.values.every((value) => isSafe(value, unit)) &&
      !answer.isTakenBack(other.start) && !answer.isMaybe(other.start) && !answer.isDismissed(other.start, other.end) && !isWarning(other);
  };
  /** "They left it one foot off and it CAVED in." The nearest amount to what went wrong is the one to avoid. */
  const isWarning = (other: Group) => {
    const before = groups.findLast((group) => group.unit && group.end <= other.start);
    const after = groups.find((group) => group.unit && group.start >= other.end);
    return answer.goesWrong(before?.end ?? 0, after?.start ?? said.length, other.start, other.end);
  };

  return groups.flatMap((group): Match[] => {
    const { unit, start, end, values } = group;
    if (!unit || !values.some((value) => wanted(unit).includes(value))) return [];
    const [less, more, lessBehind, moreBehind] = ["under", "over", "underBehind", "overBehind"] as const;
    const previous = groups.findLast((other) => other.end <= start)?.end;
    const wrongWay = limit !== undefined &&
      (limit === "min" ? answer.isLimited(start, end, previous, less, lessBehind) : answer.isLimited(start, end, previous, more, moreBehind));
    const saysNo = answer.has(["no", "noAfter", "noNo"], answer.thoughtStart(start), answer.thoughtEnd(end));

    let why: Match["why"] = null;
    if (!values.every((value) => isSafe(value, unit)) || (wrongWay && !saysNo)) why = "limit";
    else if (groups.some((other) => other !== group && disagrees(other, group))) why = "limit";
    else if (!wrongWay && answer.isDenied(start, start, end)) why = limit && answer.isLimited(start, end, previous, limit === "min" ? more : less) ? "limit" : "denied";
    else if (limit !== undefined && answer.isTooMuch(end)) why = "denied";
    else if (answer.isMaybe(start)) why = "maybe";
    if (answer.isTakenBack(start)) why = "denied";
    return [{ parts: [[start, end]], why, amount: true }];
  });
}

/** "Un pie" is one of the "pies", and "один фут" one of the "футов". */
function singulars(unit: string[], lang: Lang): string[][] {
  const word = unit[unit.length - 1];
  const other = (last: string) => [...unit.slice(0, -1), last];
  if (lang === "ru") return word.length > 3 ? [other(`${word.replace(/(ов|ах|[аеиуы])$/, "")}*`)] : [];
  if (/oare$/.test(word)) return [other(word.replace(/oare$/, "or"))];
  return /..s$/.test(word) ? [other(word.slice(0, -1))] : [];
}

type Heard = { norm: string; gap: number };

/** Numbers in the answer. "One or two" and "two to three" are one group with two values. */
function readNumbers(said: Heard[], words: Dictionary) {
  const groups: { values: number[]; start: number; end: number }[] = [];
  for (let i = 0; i < said.length; i++) {
    let number = readNumber(said, i, words);
    if (!number) continue;
    const group = { values: [number.value], start: i, end: number.next };
    for (;;) {
      const at = group.end;
      if (at >= said.length || said[at].gap > 1) break;
      // "Two, three feet"
      if (said[at].gap === 1 && (words.or.has(said[at].norm) || !readNumber(said, at, words))) break;
      number = readNumber(said, at, words) ??
        (words.or.has(said[at].norm) && at + 1 < said.length && !said[at + 1].gap ? readNumber(said, at + 1, words) : null);
      if (!number) break;
      group.values.push(number.value);
      group.end = number.next;
    }
    groups.push(group);
    i = group.end - 1;
  }
  return groups;
}

/** Reads one whole number, so "twenty-two feet" is 22 and never "two feet". */
function readNumber(said: Heard[], from: number, words: Dictionary): { value: number; next: number } | null {
  const valueAt = (i: number) => (i < said.length && (i === from || !said[i].gap) ? numberValue(said[i].norm, words) : null);
  if (words.article.has(said[from].norm)) {
    const next = valueAt(from + 1);
    if (next !== null && next < 100) return next === 0.5 ? { value: 0.5, next: from + 2 } : null;
    if (next === null) return { value: 1, next: from + 1 };
  }
  let total = 0;
  let digit: number | null = null;
  let i = from;
  for (let value = valueAt(i); value !== null; value = valueAt(i)) {
    if (/\d/.test(said[i].norm)) {
      if (i > from) break;
      return { value, next: said[i + 1] && words.numberOf.has(said[i + 1].norm) ? i + 2 : i + 1 };
    }
    if (words.times.has(said[i].norm)) {
      total += (digit ?? 1) * value;
      digit = null;
    } else if (value === 20 && digit === 4 && words.fourTwenties) {
      total += 80;
      digit = null;
    } else if (value >= 10) {
      const continues = total % 100 === 0 || (words.fourTwenties && value < 20 && (total % 100 === 60 || total % 100 === 80));
      if (digit !== null || !continues) break;
      total += value;
    } else if (value === 0.5) {
      if (i > from) break;
      return { value, next: words.article.has(said[i + 1]?.norm) ? i + 2 : i + 1 };
    } else {
      if (digit !== null || total % 10 !== 0) break;
      digit = value;
    }
    i++;
    // "treinta y dos", "one hundred and sixty", "one and a half"
    if (i < said.length && !said[i].gap && words.numberAnd.has(said[i].norm)) {
      const at = words.article.has(said[i + 1]?.norm) ? i + 2 : i + 1;
      const next = valueAt(at);
      if (next === 0.5) return { value: total + (digit ?? 0) + 0.5, next: at + 1 };
      if (at === i + 1 && next !== null && digit === null && next < total && !/\d/.test(said[at].norm)) i++;
    }
  }
  if (i === from) return null;
  const linked = i + 1 < said.length && !said[i].gap && words.numberOf.has(said[i].norm);
  return { value: total + (digit ?? 0), next: linked ? i + 1 : i };
}

function numberValue(norm: string, words: Dictionary): number | null {
  const known = words.numbers.get(norm);
  if (known !== undefined) return known;
  if (/^\d+\/\d+$/.test(norm)) {
    const [top, bottom] = norm.split("/").map(Number);
    return bottom ? top / bottom : null;
  }
  if (/^\d{1,3}(,\d{3})+$/.test(norm)) return Number(norm.replaceAll(",", ""));
  return /^\d+([.,]\d+)?$/.test(norm) ? Number(norm.replace(",", ".")) : null;
}

// ---------------------------------------------------------------------------------------------
// The answer, with everything that changes what its words mean

const MARKS = [
  "no", "noAfter", "noNo", "notNo", "next", "after", "afterBehind", "before", "beforeBehind", "first", "under", "underBehind",
  "over", "overBehind", "about", "tooMuch", "tooLittle", "enough", "bad", "if", "seen", "either", "takeBack",
  "then", "until", "already", "letGo",
] as const;
/** Found on their own, because they can share words with the ones above. */
const HINTS = ["perhaps", "onlyIf", "onlyIfBehind", "provided", "notIf", "danger", "asks"] as const;
type Kind = (typeof MARKS)[number] | (typeof HINTS)[number];
type Mark = { kinds: Set<Kind>; start: number; end: number };
type Answer = ReturnType<typeof listen>;

/** How many words can stand between "before" and the action it belongs to: "before I get out". */
const REACH = 2;
/** The same for "if": "if the boss gets out". Characters in Mandarin. */
const IF_REACH = (lang: Lang) => (lang === "zh" ? 8 : 3);

function listen(transcript: string, lang: Lang) {
  const words = dictionary(lang);
  const said = withoutFillers(tokenize(transcript, lang), words);
  const same = lang === "ko" ? sameKoreanWord : sameWord;
  const rowAt = (i: number, row: string[], acrossCommas = false) =>
    i + row.length <= said.length &&
    row.every((wanted, j) => same(said[i + j].norm, wanted) && (j === 0 || said[i + j].gap <= (acrossCommas ? 1 : 0)));

  /** Where the words end if one of the rows starts at `i`. */
  const wordsAt = (i: number, rows: string[][]): number | null => {
    const row = rows.find((candidate) => rowAt(i, candidate));
    return row ? i + row.length : null;
  };

  /** The longest row wins, so "no matter" isn't a no. */
  const find = (rows: Dictionary["marks"]) => {
    const found: Mark[] = [];
    for (let i = 0; i < said.length; ) {
      const here = rows.filter((mark) => rowAt(i, mark.row, lang === "ru"));
      const length = Math.max(1, ...here.map((mark) => mark.row.length));
      const kinds = new Set(here.filter((mark) => mark.row.length === length).flatMap((mark) => [...mark.kinds]));
      if (kinds.size) found.push({ kinds, start: i, end: i + length });
      i += length;
    }
    return found;
  };
  const marks = find(words.marks);
  const hints = find(words.hints);
  const has = (kinds: Kind[], from: number, to: number) =>
    [...marks, ...hints].some((mark) => mark.start >= from && mark.end <= to && kinds.some((kind) => mark.kinds.has(kind)));

  const starts = said.map((token, i) =>
    (token.gap > 0 && !(lang === "ru" && token.gap === 1 && /^(что|чтобы|как)$/.test(token.norm))) ||
    marks.some((mark) => mark.start === i && mark.kinds.has("next")) ||
    (lang === "ko" && i > 0 && koreanThoughtEnds(said[i - 1].norm, token.norm)));
  const thoughtStart = (i: number) => {
    while (i > 0 && !starts[i]) i--;
    return i;
  };
  const thoughtEnd = (i: number) => {
    while (i < said.length && !starts[i]) i++;
    return i;
  };

  /** How many of these words aren't among the small ones the rule listens for. */
  const otherWords = (from: number, to: number) => {
    let count = 0;
    for (let i = from; i < to; i++) if (!marks.some((mark) => i >= mark.start && i < mark.end)) count++;
    return count;
  };
  const sentenceStart = (i: number) => {
    while (i > 0 && said[i].gap < 2) i--;
    return i;
  };

  // Pieces between punctuation. A lone "no" between two of them takes back the one before it.
  const pieces: [number, number][] = [];
  said.forEach((token, i) => (i === 0 || token.gap ? pieces.push([i, i + 1]) : (pieces[pieces.length - 1][1] = i + 1)));
  const isMark = ([from, to]: [number, number], kind: Kind) =>
    marks.some((mark) => mark.start === from && mark.end === to && mark.kinds.has(kind));
  /** The piece after the ones that only say "no" or "sorry, no", starting at piece `p`. */
  const afterTakeBack = (p: number) => {
    const mark = marks.find((m) => m.start === pieces[p][0] && m.kinds.has("takeBack"));
    const last = mark ? pieces.findIndex(([, to]) => to === mark.end) : -1;
    return last < 0 || said[pieces[last][1] - 1].asked ? p : last + 1;
  };
  const takenBack = pieces.map((_, p) => {
    let next = p + 1;
    while (next < pieces.length && afterTakeBack(next) > next) next = afterTakeBack(next);
    return next > p + 1 && next < pieces.length && afterTakeBack(p) === p;
  });

  /** Do these words set a condition that isn't the danger itself? "IF THE BOSS IS AROUND" */
  const isCondition = (from: number, to: number, start: Kind[] = ["onlyIf"]) => {
    const opens = hints.some((hint) => start.some((kind) => hint.kinds.has(kind)) && hint.start >= from && !otherWords(from, hint.start) &&
      (hint.end < to || (hint.end === to && hint.end - hint.start > 1)));
    const closes = has(["onlyIfBehind"], from, to) || (lang === "ko" && to - from > 1 && /면$/.test(said[to - 1].norm));
    return (opens || closes) && !has(["danger"], from, to);
  };

  /** "Until" behind a no: "I don't call him UNTIL I'm out." */
  const isWaitedFor = (mark: Mark) => mark.kinds.has("until") && mark.start > 0 && has(["no"], thoughtStart(mark.start - 1), mark.start);

  return {
    lang, said, words, has, thoughtStart, thoughtEnd,

    wordsAt,
    /** The first place from `from` where one of the rows starts, before `limit`. */
    nextWords(from: number, limit: number, rows: string[][]): [number, number] | null {
      for (let i = from; i < limit; i++) {
        const end = wordsAt(i, rows);
        if (end !== null) return [i, end];
      }
      return null;
    },
    spans: (match: Match): Span[] => match.parts.map(([from, to]) => ({ start: said[from].start, end: said[to - 1].end })),

    /** Is there a no in the same thought? For words that rule an answer out, "I don't wait" is a no too. */
    isDenied(first: number, last: number, end: number, ruling = false): boolean {
      const ahead = has(ruling ? ["no", "noNo", "noAfter", "notNo"] : ["no", "noNo", "noAfter"], thoughtStart(first), last);
      const behind = has(["noNo"], end, thoughtEnd(end));
      return ahead !== behind || has(["noAfter"], end, thoughtEnd(end));
    },
    /** Only a condition, so not a promise: "if I get out". "If I see that I get out" is one. */
    isMaybe(start: number): boolean {
      if (lang === "ko" && thoughtEnd(start + 1) < said.length && /면$/.test(said[thoughtEnd(start + 1) - 1].norm)) return true;
      const mark = marks.findLast((m) => m.kinds.has("if") && m.start >= thoughtStart(start) && m.end <= start);
      if (hints.some((hint) => hint.kinds.has("notIf") && hint.start === mark?.start)) return false;
      return mark !== undefined && start - mark.end <= IF_REACH(lang) && !has(["seen"], mark.end, start);
    },
    /** "I MIGHT tell him", "MAYBE, I'll tell him", "je le dis PEUT-ÊTRE". */
    isHedged(start: number, end: number): boolean {
      const opens = thoughtStart(start);
      const closes = thoughtEnd(end);
      const before = opens > 0 && said[opens].gap < 2 ? thoughtStart(opens - 1) : opens;
      return hints.some((hint) => hint.kinds.has("perhaps") && (
        (hint.start >= opens && hint.end <= start && start - hint.end <= REACH) ||
        (hint.start >= start && hint.end <= closes && (hint.start <= end || hint.end === closes)) ||
        (hint.start >= before && hint.end === opens && !otherWords(before, hint.start))
      ));
    },
    /**
     * Is what's said at [start, end) only true on a condition? "I tell him IF HE'S AROUND". One in front
     * of the first fact sets the scene, so with `others`, the places of the other facts, it counts from
     * the second one on.
     */
    hasCondition(start: number, end: number, others?: Range[]): boolean {
      const opens = thoughtStart(start);
      const closes = thoughtEnd(end);
      const tail = hints.find((hint) => (hint.kinds.has("onlyIf") || hint.kinds.has("provided")) && hint.start >= end && hint.start <= closes);
      if (tail && said[tail.start].gap < 2 && !has(["asks"], start, end) && !has(["over", "overBehind"], end, tail.start)) {
        const to = thoughtEnd(tail.end);
        // "I tell him, if he isn't there I call the office": that condition belongs to what follows.
        const isLast = to === said.length || said[to].gap > 1;
        const isShort = to - tail.end <= IF_REACH(lang) + 1;
        if ((tail.start < closes || (isLast && isShort)) && isCondition(tail.start, to, ["onlyIf", "provided"])) return true;
      }

      const saidBefore = (at: number) => !others || others.some(([, to]) => to <= at);
      if (saidBefore(opens) && isCondition(opens, start)) return true;
      // The thought in front, past the likes of "well" and "then".
      for (let to = opens; to > 0 && said[to].gap < 2; to = thoughtStart(to - 1)) {
        const from = thoughtStart(to - 1);
        if (!otherWords(from, to)) continue;
        return saidBefore(from) && !others?.some(([at]) => at >= from && at < to) && isCondition(from, to);
      }
      return false;
    },
    /** Does an "or" join what ends at `from` to the fact that starts at `to`? */
    isChoice(from: number, to: number): boolean {
      if (from > to) return false;
      if (lang === "ko" && to - from <= REACH && said[from - 1].norm.endsWith("거나")) return true;
      const mark = marks.findLast((m) => m.kinds.has("either") && m.start >= from && m.end <= to);
      return mark !== undefined && to - mark.end <= REACH && !said.slice(mark.end, to + 1).some((token) => token.gap);
    },
    /** "Three feet is too high." */
    isTooMuch: (end: number) => has(["tooMuch"], end, Math.min(thoughtEnd(end), end + REACH + 3)),
    /** "One's plenty." */
    isEnough: (end: number) => has(["enough"], end, Math.min(thoughtEnd(end), end + REACH + 1)),
    /** "One foot isn't enough", "one foot is too close". */
    isDismissed(start: number, end: number): boolean {
      const [from, to] = [thoughtStart(start), thoughtEnd(end)];
      // "One foot never caved in on me" is no warning.
      return has(["tooLittle"], from, to) || (has(["no", "noAfter", "noNo"], from, to) && !has(["bad"], from, to));
    },
    /** Does something go wrong in the same sentence, between the amounts on either side? "A foot off, and it caved in." */
    goesWrong(previous: number, next: number, start: number, end: number): boolean {
      const from = Math.max(previous, sentenceStart(start));
      let to = end;
      while (to < next && said[to].gap < 2) to++;
      return marks.some((mark) => mark.kinds.has("bad") && mark.start >= from && mark.end <= to && !has(["no", "noAfter"], thoughtStart(mark.start), thoughtEnd(mark.end)));
    },
    isTakenBack: (i: number) => takenBack[pieces.findIndex(([from, to]) => i >= from && i < to)],

    /** Is the amount at [start, end) turned into a maximum (or a minimum)? `previous` is where the amount before it ends. */
    isLimited(start: number, end: number, previous: number | undefined, ahead: Kind, behind?: Kind): boolean {
      let at = start;
      for (let mark = marks.find((m) => m.end === at); mark && said[at].gap < 2; mark = marks.find((m) => m.end === at)) {
        // "One foot isn't enough, two feet": the first half is about the one foot.
        if (mark.start === previous && said[at].gap) break;
        if (mark.kinds.has(ahead)) return true;
        if (!mark.kinds.has("about")) break;
        at = mark.start;
      }
      if (!behind) return false;
      const stop = thoughtEnd(end);
      const next = pieces.find(([from]) => from === stop);
      return has([behind], end, stop) || (next !== undefined && isMark(next, behind));
    },

    /** The thought that has to happen first, in "I don't call him UNTIL I'M OUT". */
    postponed(start: number): [number, number] | null {
      const next = thoughtEnd(start + 1);
      const waits = marks.some((mark) => mark.start === next && mark.kinds.has("until"));
      return waits && has(["no"], thoughtStart(start), next) ? [next, thoughtEnd(next + 1)] : null;
    },

    /**
     * Is there something else to do before the action at `start`, which has to come first? "I lay this
     * pipe, THEN I get out." "FIRST I take a picture, I get out..." What someone sees, says no to or
     * lets go of doesn't count. `same` is where that action is said.
     */
    comesSecond(start: number, same: number[]): boolean {
      const isElse = (from: number, to: number, least = 2) =>
        otherWords(from, to) >= least && !has(["if", "seen", "after", "no", "letGo", "bad"], from, to) && !same.some((at) => at >= from && at < to);
      const opens = thoughtStart(start);
      const then = marks.findLast((mark) => mark.kinds.has("then") && mark.start >= opens && mark.end <= start && start - mark.end <= REACH);
      if (then && then.start > 0 && isElse(sentenceStart(then.start - (said[then.start].gap > 1 ? 1 : 0)), then.start)) return true;
      // "사진 찍은 다음에 나가요": the "after" stands behind the other thing.
      const behind = marks.find((mark) => mark.kinds.has("afterBehind") && mark.end === opens);
      if (behind && isElse(thoughtStart(behind.start), behind.start, 1)) return true;
      return marks.some((mark) => mark.kinds.has("first") && mark.end <= opens && isElse(thoughtStart(mark.start), thoughtEnd(mark.end)));
    },

    /**
     * Where the action comes in the order of events, which isn't always where it comes in the
     * sentence. In "before I get out I tell him", "before" belongs to the first action after it.
     */
    when(start: number, end: number, actions: number[]): number {
      const far = said.length + 1;
      const from = thoughtStart(start);
      // "I call him from outside", "ya estando afuera": out by then, wherever it stands.
      const done = marks.some((mark) => (mark.kinds.has("already") && mark.start >= start && mark.end <= end) ||
        (mark.kinds.has("after") && mark.start <= start && mark.end > start));
      if (done) return start - 2 * far;
      const lead = marks.findLast((mark) => mark.start >= from && mark.end <= start && start - mark.end <= REACH &&
        (mark.kinds.has("after") || mark.kinds.has("before") || mark.kinds.has("first") || isWaitedFor(mark)) &&
        !actions.some((action) => action >= mark.end && action < start));
      const tail = marks.find((mark) => mark.start === end && !said[end].gap &&
        (mark.kinds.has("beforeBehind") || mark.kinds.has("afterBehind") || mark.kinds.has("first")));
      if (tail?.kinds.has("beforeBehind") || lead?.kinds.has("before")) return start + far;
      if (tail?.kinds.has("afterBehind") || (lead && (lead.kinds.has("after") || isWaitedFor(lead)))) return start - 2 * far;
      return lead || tail ? start - far : start;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Word lists, prepared once per language

type Dictionary = {
  marks: { row: string[]; kinds: Set<Kind> }[];
  hints: { row: string[]; kinds: Set<Kind> }[];
  numbers: Map<string, number>;
  times: Set<string>;
  or: Set<string>;
  numberAnd: Set<string>;
  numberOf: Set<string>;
  article: Set<string>;
  filler: Set<string>;
  fourTwenties: boolean;
  unitFirst: boolean;
};
const dictionaries = new Map<Lang, Dictionary>();

function dictionary(lang: Lang): Dictionary {
  const known = dictionaries.get(lang);
  if (known) return known;
  const words: Words = wordsFor(lang);
  const rowsOf = (list: readonly Kind[]) => {
    const rows = new Map<string, { row: string[]; kinds: Set<Kind> }>();
    for (const kind of list) {
      for (const phrase of words[kind] ?? []) {
        const row = wantedWords(phrase, lang);
        const entry = rows.get(row.join(" ")) ?? { row, kinds: new Set<Kind>() };
        entry.kinds.add(kind);
        rows.set(row.join(" "), entry);
      }
    }
    return [...rows.values()].filter((entry) => entry.row.length);
  };
  const set = (list: string[] = []) => new Set(list.map((word) => wantedWords(word, lang).join(" ")));
  const made: Dictionary = {
    marks: rowsOf(MARKS),
    hints: rowsOf(HINTS),
    numbers: new Map(Object.entries(words.numbers).map(([word, value]) => [normalize(word, lang), value])),
    times: set(["hundred", "thousand", "mươi", "chục", "trăm", "十", "百", "千", "백"]),
    or: set(words.or),
    numberAnd: set(words.numberAnd),
    numberOf: set(words.numberOf),
    article: set(words.article),
    filler: set(words.filler),
    fourTwenties: lang === "fr",
    unitFirst: words.unitFirst ?? false,
  };
  // "육십", "이십사": Korean writes a whole number as one word.
  if (lang === "ko") {
    const digits = "일이삼사오육칠팔구";
    for (let n = 10; n < 100; n++) {
      const tens = Math.floor(n / 10);
      made.numbers.set(normalize(`${tens > 1 ? digits[tens - 1] : ""}십${n % 10 ? digits[(n % 10) - 1] : ""}`, lang), n);
    }
  }
  dictionaries.set(lang, made);
  return made;
}

// ---------------------------------------------------------------------------------------------
// Words

export type Token = {
  norm: string;
  start: number;
  end: number;
  /** What stands before it: nothing, a comma (1), or the end of a sentence (2). */
  gap: number;
  /** A question mark follows. */
  asked: boolean;
};

const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u;
const WORD = /[\p{L}\p{N}\p{M}]/u;
const DIGIT = /\p{Nd}/u;
const APOSTROPHE = /['\u2019\u02bc]/u;
const JOINER = /[\s\-\u2010-\u2015/~\uff5e\u301c]/u;
const SENTENCE_END = /[.!?;\n\u2026\u3002\uff01\uff1f\uff1b]/u;

/** Vietnamese tone marks change the word ("hai" is two, "hại" is harm), so they are kept. */
const KEEP_MARKS = new Set(["vi"]);
/** "d'abord" is two words in French. "Don't" is one in English. */
const SPLIT_APOSTROPHE = new Set(["fr"]);

function normalize(raw: string, lang: Lang): string {
  let text = raw.normalize("NFKC").toLowerCase().replace(/['\u2019\u02bc]/gu, "");
  if (lang === "es" && text === "sí") return text; // "Sí" is a yes, "si" is an if.
  if (!KEEP_MARKS.has(lang)) text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return text.normalize("NFC");
}

export function tokenize(text: string, lang: Lang): Token[] {
  const tokens: Token[] = [];
  let gap = 0;
  let start = -1;
  const push = (from: number, to: number, norm = normalize(text.slice(from, to), lang)) => {
    if (!norm) return;
    tokens.push({ norm, start: from, end: to, gap, asked: false });
    gap = 0;
  };
  const flush = (end: number) => {
    if (start < 0) return;
    const tail = lang === "ko" ? KOREAN_TAIL.exec(text.slice(start, end)) : null;
    if (tail?.index) push(start, start + tail.index);
    push(tail?.index ? start + tail.index : start, end);
    start = -1;
  };

  for (let i = 0; i < text.length; ) {
    const char = String.fromCodePoint(text.codePointAt(i)!);
    const next = i + char.length;
    const before = text[i - 1] ?? "";
    const after = text[next] ?? "";
    if (CJK.test(char)) {
      flush(i);
      push(i, next);
    } else if (WORD.test(char)) {
      // "2ft" is a number and a unit.
      if (start >= 0 && WORD.test(before) && DIGIT.test(before) !== DIGIT.test(char)) flush(i);
      if (start < 0) start = i;
    } else if (DIGIT.test(before) && /['\u2019\u2032]/u.test(char)) {
      flush(i);
      push(i, next, "ft");
    } else if (DIGIT.test(before) && /["\u201d\u2033]/u.test(char)) {
      flush(i);
      push(i, next, "inches");
    } else if (/[.,/]/.test(char) && DIGIT.test(before) && DIGIT.test(after)) {
      // "2.5" and "1/2" are one number, so they never read as "2" or "5".
    } else if (APOSTROPHE.test(char) && WORD.test(before) && WORD.test(after)) {
      if (SPLIT_APOSTROPHE.has(lang)) flush(i);
    } else {
      flush(i);
      if (/[?\uff1f]/.test(char) && tokens.length) tokens[tokens.length - 1].asked = true;
      if (SENTENCE_END.test(char)) gap = 2;
      else if (!JOINER.test(char)) gap = Math.max(gap, 1);
    }
    i = next;
  }
  flush(text.length);
  return tokens;
}

function withoutFillers(tokens: Token[], words: Dictionary): Token[] {
  const kept: Token[] = [];
  let gap = 0;
  for (const token of tokens) {
    gap = Math.max(gap, token.gap);
    if (words.filler.has(token.norm)) continue;
    kept.push({ ...token, gap });
    gap = 0;
  }
  return kept;
}

function sameWord(said: string, wanted: string): boolean {
  return wanted.endsWith("*") ? said.startsWith(wanted.slice(0, -1)) : said === wanted;
}

// Korean glues particles to words and links thoughts with word endings.
const KOREAN_PARTICLE = /^(은|는|이|가|을|를|에|에는|에서|에게|한테|께|로|으로|요|이요|이에요|예요|에요|입니다|이고|부터|만|도|의|씩)$/;
const KOREAN_TAIL = /(?:(?:이상|이하|이내|미만|정도|쯤)(?:은|는|이|가|을|를|에|로|으로|요|이요|이에요|예요|입니다|이고)?|(?<=피트|센티|미터|인치)이?나)$/;
const KOREAN_LINK = /(고|서|면|지만|니까|는데|며|다음|다음에|후에|뒤에)$/;

function sameKoreanWord(said: string, wanted: string): boolean {
  return sameWord(said, wanted) || (said.startsWith(wanted) && KOREAN_PARTICLE.test(said.slice(wanted.length)));
}

function koreanThoughtEnds(previous: string, next: string): boolean {
  if (/^(보고|신고|경고|사고)$/.test(previous)) return false;
  // "나가면 안 돼요": the no belongs to the word before it.
  return KOREAN_LINK.test(previous) && !(previous.endsWith("면") && /^(안|않)/.test(next));
}
