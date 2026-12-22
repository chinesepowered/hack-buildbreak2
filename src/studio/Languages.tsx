import { language } from "../../shared/languages";
import type { Script } from "../../shared/types";
import type { Translation } from "../hedra/write";
import { SelfTest, Text } from "./Review";

export type TranslationState = { state: "working" } | { state: "failed"; error: string } | ({ state: "ready"; checking?: boolean } & Translation);

type Props = {
  english: Script;
  translations: Record<string, TranslationState>;
  locked: boolean;
  onChange: (lang: string, script: Script) => void;
  /** Runs after an edit, so the English beside it is never out of date. */
  onCheckAgain: (lang: string) => void;
  onRetry: (lang: string) => void;
};

/** Each translation next to a blind translation back, so a supervisor can check a language they don't read. */
export function Languages({ english, translations, locked, onChange, onCheckAgain, onRetry }: Props) {
  return (
    <div className="languages">
      {Object.entries(translations).map(([lang, item]) => (
        <section key={lang} className="card">
          <h2 lang={lang}>{language(lang).native} <span>{language(lang).english}</span></h2>
          {item.state === "working" ? <p className="working">Translating, then translating back…</p>
            : item.state === "failed" ? <p className="failed">{item.error} <button className="quiet" onClick={() => onRetry(lang)}>Try again</button></p>
            : (
              <>
                <table>
                  <thead><tr><th>What workers hear</th><th>What that says in English{item.checking && " (checking…)"}</th></tr></thead>
                  <tbody>
                    {[...item.script.lines, ...item.script.questions].map(({ id, text }) => (
                      <tr key={id}>
                        <td>
                          <Text label={`${language(lang).english}: ${english.lines.find((line) => line.id === id)?.text ?? "question"}`} lang={lang} value={text} locked={locked}
                            onBlur={() => onCheckAgain(lang)}
                            onChange={(next) => onChange(lang, {
                              ...item.script,
                              lines: item.script.lines.map((line) => (line.id === id ? { ...line, text: next } : line)),
                              questions: item.script.questions.map((question) => (question.id === id ? { ...question, text: next } : question)),
                            })} />
                        </td>
                        <td>{item.back[id] ?? "No translation back for this line."}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {item.script.questions.map((question) => <SelfTest key={question.id} question={question} lang={lang} />)}
              </>
            )}
        </section>
      ))}
    </div>
  );
}
