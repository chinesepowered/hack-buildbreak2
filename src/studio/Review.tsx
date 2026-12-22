import { checkAnswer } from "../../shared/answerCheck";
import type { Point, Question, Script } from "../../shared/types";
import { Marked } from "../components/bits";

type Props = { script: Script; noticed: string[]; locked: boolean; onChange: (script: Script) => void; onAdd: (hazard: string) => void };

/** The English talk. Everything here can be edited before it is translated. */
export function Review({ script, noticed, locked, onChange, onAdd }: Props) {
  const setLine = (id: string, text: string) =>
    onChange({ ...script, lines: script.lines.map((line) => (line.id === id ? { ...line, text, en: text } : line)) });
  const setQuestion = (id: string, change: Partial<Question>) =>
    onChange({ ...script, questions: script.questions.map((question) => (question.id === id ? { ...question, ...change } : question)) });

  return (
    <div className="review">
      <label className="visually-hidden" htmlFor="talk-title">Title</label>
      <input id="talk-title" className="review-title" value={script.title} readOnly={locked} maxLength={80} onChange={(event) => onChange({ ...script, title: event.target.value })} />

      <h3>What Yuzu says</h3>
      <ol className="review-lines">
        {script.lines.map((line, i) => (
          <li key={line.id}>
            <Text label={`Line ${i + 1}`} value={line.text} locked={locked} onChange={(text) => setLine(line.id, text)} />
          </li>
        ))}
      </ol>

      {noticed.length > 0 && (
        <aside className="noticed">
          <h3>Also in the photo</h3>
          <ul>
            {noticed.map((hazard) => (
              <li key={hazard}>{hazard}{!locked && <button className="quiet" onClick={() => onAdd(hazard)}>Add it to the talk</button>}</li>
            ))}
          </ul>
        </aside>
      )}

      <h3>What he asks</h3>
      {script.questions.map((question, i) => (
        <section key={question.id} className="review-question">
          <Text label={`Question ${i + 1}`} value={question.text} locked={locked} onChange={(text) => setQuestion(question.id, { text, en: text })} />
          <div className="review-facts">
            <p>An answer has to include</p>
            {question.points.map((point) => (
              <Fact key={point.id} point={point} locked={locked}
                onChange={(accept) => setQuestion(question.id, { points: question.points.map((item) => (item.id === point.id ? { ...item, accept } : item)) })} />
            ))}
          </div>
          <SelfTest question={question} lang={script.language} />
        </section>
      ))}
    </div>
  );
}

export function Text({ label, value, locked, lang, onChange, onBlur }: {
  label: string; value: string; locked?: boolean; lang?: string; onChange: (text: string) => void; onBlur?: () => void;
}) {
  return (
    <span className="grow" data-value={value}>
      <textarea aria-label={label} rows={1} lang={lang} value={value} readOnly={locked} maxLength={400} onChange={(event) => onChange(event.target.value)} onBlur={onBlur} />
    </span>
  );
}

function Fact({ point, locked, onChange }: { point: Point; locked: boolean; onChange: (accept: string[]) => void }) {
  return (
    <details className="fact">
      <summary><b>{point.en}</b> <span>{point.accept.length} ways to say it</span></summary>
      <textarea aria-label={`Phrases that count for ${point.en}`} rows={4} readOnly={locked} defaultValue={point.accept.join("\n")}
        onBlur={(event) => onChange(event.target.value.split("\n").map((phrase) => phrase.trim().toLowerCase()).filter(Boolean))} />
      <p>One per line. <code>notif*</code> matches any ending, <code>get + out</code> needs both words.</p>
    </details>
  );
}

/** Runs the two example answers through the same rule the server uses. */
export function SelfTest({ question, lang }: { question: Question; lang: string }) {
  return (
    <ul className="selftest" aria-label="Test answers">
      {([[question.right, true], [question.wrong, false]] as const).map(([answer, shouldPass]) => {
        const result = checkAnswer(answer, question.points, lang);
        const works = result.passed === shouldPass;
        return (
          <li key={answer} data-works={works} data-passed={result.passed}>
            <span>“<Marked text={answer} lang={lang} spans={result.hits.flatMap((hit) => hit.spans)} />”</span>
            <b>{result.passed ? "Signs off" : "Doesn't sign off"}{works ? "" : shouldPass ? ", but should" : ", but shouldn't"}</b>
          </li>
        );
      })}
    </ul>
  );
}
