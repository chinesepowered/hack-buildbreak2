import { useState } from "react";
import { checkAnswer } from "../../shared/answerCheck";
import { language, SAMPLE_LANGUAGES, type SampleLang } from "../../shared/languages";
import { sampleScript } from "../../shared/samples";
import { TRIES } from "../../shared/samples/tries";
import type { CheckResult, Question } from "../../shared/types";
import { problems, wrongWords } from "../lib/reasons";
import { Marked } from "./bits";

type Ask = keyof typeof TRIES;
const ASKS: [Ask, string][] = [["see-crack", "A crack in the wall"], ["how-far", "How far back"]];

/** The same check the server runs, here to play with. */
export function RuleTester() {
  const [lang, setLang] = useState<SampleLang>("en");
  const [ask, setAsk] = useState<Ask>("see-crack");
  const [answer, setAnswer] = useState(TRIES["see-crack"].en[0].said);
  const question = askedIn(ask, lang);
  const tries = TRIES[ask][lang];
  const pick = (nextAsk: Ask, nextLang: SampleLang) => {
    setAsk(nextAsk);
    setLang(nextLang);
    setAnswer(TRIES[nextAsk][nextLang][0].said);
  };

  return (
    <div className="tester">
      <div className="tester-tabs" role="group" aria-label="Language">
        {SAMPLE_LANGUAGES.map((code) => (
          <button key={code} lang={code} aria-pressed={lang === code} onClick={() => pick(ask, code)}>{language(code).native}</button>
        ))}
      </div>
      <div className="tester-asks" role="group" aria-label="Question">
        {ASKS.map(([id, name]) => <button key={id} aria-pressed={ask === id} onClick={() => pick(id, lang)}>{name}</button>)}
      </div>
      <p className="tester-question" lang={lang}>{question.text}</p>
      {lang !== "en" && <p className="tester-gloss">{question.en}</p>}
      <div className="tester-tries">
        {tries.map(({ said, en }) => (
          <button key={said} aria-pressed={answer === said} onClick={() => setAnswer(said)}>
            <span lang={lang}>{said}</span>
            {en && <small>{en}</small>}
          </button>
        ))}
      </div>
      <label htmlFor="try">Or try to fool it</label>
      <input id="try" lang={lang} value={answer} onChange={(event) => setAnswer(event.target.value)} maxLength={200} autoComplete="off" />
      <Verdict question={question} answer={answer} lang={lang} />
    </div>
  );
}

export const askedIn = (ask: Ask, lang: SampleLang): Question =>
  sampleScript("trench", lang).questions.find((question) => question.id === ask)!;

/** An answer, the words that decided it, and what they decided. */
export function Verdict({ question, answer, lang }: { question: Question; answer: string; lang: string }) {
  const result = checkAnswer(answer, question, lang);
  return (
    <div className="tester-result" data-passed={result.passed} aria-live="polite">
      <p className="tester-said"><Marked text={answer || "…"} lang={lang} spans={result.hits.flatMap((hit) => hit.spans)} wrong={wrongWords(result)} /></p>
      <ul className="facts">
        {result.hits.map((hit) => <li key={hit.point} data-hit="yes">{factOf(question, hit.point)}</li>)}
        {problems({ transcript: answer, ...inEnglish(question, result) }).map((problem) => <li key={problem} data-hit="no">{problem}</li>)}
      </ul>
      <p className="tester-verdict">{result.passed ? "Signed off." : "Not signed off. Yuzu plays that part again and asks once more."}</p>
    </div>
  );
}

const factOf = (question: Question, id: string) => question.points.find((point) => point.id === id)!.en;

/** The result with each fact's English name, as the server stores it. */
export function inEnglish(question: Question, result: CheckResult) {
  return {
    ...result,
    hits: result.hits.map((hit) => ({ ...hit, en: factOf(question, hit.point) })),
    missed: result.missed.map((miss) => ({ ...miss, en: factOf(question, miss.point) })),
  };
}
