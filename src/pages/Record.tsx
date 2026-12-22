import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { language } from "../../shared/languages";
import { Waiting } from "../App";
import { Marked } from "../components/bits";
import { download, recordToCsv } from "../lib/csv";
import { formatDate, formatTime } from "../lib/format";
import { problems, wrongWords } from "../lib/reasons";
import { boardPath, Link } from "../lib/route";

const RESULT = { signed: "Signed off", needs_person: "Not signed: needs a word in person", answering: "Not finished", watching: "Not finished", joined: "Not finished" };

/** The sheet for the site file. Prints on one or two pages. */
export function RecordSheet({ talkId, supervisorKey: key }: { talkId: string; supervisorKey: string }) {
  const record = useQuery(api.talks.record, { talkId, key });
  if (record === undefined) return <Waiting />;
  if (!record) return <main className="plain-page"><h1>This record isn't available</h1><p>Talks are deleted after two days, so print or download the record the same day.</p></main>;
  const signed = record.crew.filter((member) => member.status === "signed").length;
  const rules = [...new Set(record.crew.flatMap((member) => member.answers.map((answer) => answer.rule)))];
  return (
    <main className="sheet">
      <nav className="sheet-nav">
        <Link href={boardPath(talkId, key)}>Back to the board</Link>
        <span>
          <button className="button button-small" onClick={() => print()}>Print</button>
          <button className="button button-small button-plain" onClick={() => download(`toolbox-talk-${record.code}.csv`, recordToCsv(record), "text/csv")}>Download CSV</button>
        </span>
      </nav>
      <header>
        <div>
          <h1>{record.title}</h1>
          <p>{[record.place, formatDate(record.startedAt), formatTime(record.startedAt)].filter(Boolean).join(" · ")}</p>
        </div>
        <p className="tally"><b>{signed}<span>/{record.crew.length}</span></b> signed off</p>
      </header>
      {record.source === "simulated" && <p className="notice">This talk came from a simulated Hedra run. It is a demonstration, not a training record.</p>}

      <section>
        <h2>What the crew was told</h2>
        <ol>{record.lines.map((line) => <li key={line}>{line}</li>)}</ol>
      </section>

      <section>
        <h2>Who answered, in their own words</h2>
        <table>
          <thead><tr><th>Name</th><th>Result</th><th>Answers</th></tr></thead>
          <tbody>
            {record.crew.map((member, i) => (
              <tr key={i}>
                <td><b>{member.name}</b><br />{language(member.language).english}{member.practice && <><br /><span className="tag tag-soft">practice</span></>}</td>
                <td>{RESULT[member.status]}{member.signedAt && <><br />{formatTime(member.signedAt)}{member.signedBy === "supervisor" ? ", in person" : member.signedBy === "typed" ? ", typed" : ", out loud"}</>}</td>
                <td>
                  {member.answers.map((answer, j) => (
                    <p key={j} className="sheet-answer">
                      <span>{answer.question}</span>
                      <Marked text={answer.transcript} lang={member.language} spans={answer.hits.flatMap((hit) => hit.spans)} wrong={wrongWords(answer)} />
                      <em>{[...answer.hits.map((hit) => `✓ ${hit.en}`), ...problems(answer).map((problem) => `✗ ${problem}`)].join("   ")}</em>
                    </p>
                  ))}
                  {!member.answers.length && "No answers yet"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <footer>
        Talk {record.code}. {rules.length > 0 && <>Answers judged by <Link href="/rule">sign-off rule {rules.join(" and ")}</Link>. </>}This record is deleted from Toolbox Talk on {formatDate(record.expiresAt)}, so keep this copy.
      </footer>
    </main>
  );
}
