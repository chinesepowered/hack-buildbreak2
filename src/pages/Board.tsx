import { useConvex, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { language } from "../../shared/languages";
import { Waiting } from "../App";
import { Yuzu } from "../art/Yuzu";
import { Brand, Notice, QrCode } from "../components/bits";
import { CrewRow } from "../components/CrewRow";
import { download, recordToCsv } from "../lib/csv";
import { formatDate, problem } from "../lib/format";
import { Link, navigate, recordPath, workerPath } from "../lib/route";
import { strings } from "../lib/strings";

type Props = { talkId: string; supervisorKey: string };

/** The supervisor's view: a sign to scan on one side, the crew filling in on the other. */
export function Board({ talkId, supervisorKey: key }: Props) {
  const convex = useConvex();
  const board = useQuery(api.talks.board, { talkId, key });
  const heard = useQuery(api.talks.heard, { talkId, key });
  const settle = useMutation(api.crew.settle);
  const practice = useMutation(api.practice.start);
  const remove = useMutation(api.talks.remove);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);

  if (board === undefined) return <Waiting />;
  if (board === null) {
    return (
      <main className="plain-page">
        <Brand />
        <h1>This board isn't available</h1>
        <p>Talks are deleted after two days. If yours is newer, open the full supervisor link, including the part after the #.</p>
        <Link href="/" className="button">Start a new talk</Link>
      </main>
    );
  }

  const { talk, crew } = board;
  const link = location.origin + workerPath(talk.code);
  const signed = crew.filter((member) => member.status === "signed").length;
  const waiting = crew.filter((member) => member.status === "needs_person");
  const saying = new Map(heard?.map((row) => [row.crewId as string, row.text]));
  const attempt = (work: Promise<unknown>) => {
    setError(undefined);
    work.catch((failure) => setError(problem(failure)));
  };

  const sendPractice = talk.status === "live" && (
    <button className="button" onClick={() => attempt(practice({ talkId, key }))}>Send in a practice crew</button>
  );

  return (
    <div className="board">
      <header className="board-bar">
        <Brand />
        <nav>
          <Link href={recordPath(talkId, key)}>Print the record</Link>
          <button onClick={() => attempt(convex.query(api.talks.record, { talkId, key }).then((record) => {
            if (record) download(`toolbox-talk-${talk.code}.csv`, recordToCsv(record), "text/csv");
          }))}>Download CSV</button>
          <button onClick={() => {
            if (confirm("Delete this talk, with every name and answer in it?")) attempt(remove({ talkId, key }).then(() => navigate("/")));
          }}>Delete talk</button>
        </nav>
      </header>

      <aside className="sign">
        <div className="sign-band">{strings("en").scan}</div>
        <div className="sign-body">
          <QrCode value={link} label={`QR code for ${link}`} />
          <p className="sign-code">{talk.code}</p>
          <p className="sign-link">{link.replace(/^https?:\/\//, "")}</p>
          <ul className="sign-languages">
            {/* A sign for people who may not read English has to say it their way too. */}
            {talk.languages.filter(({ code }) => code !== "en").map(({ code, ready }) => (
              <li key={code} lang={code} title={language(code).english} data-ready={ready || undefined}>{strings(code).scan}</li>
            ))}
          </ul>
        </div>
        <div className="sign-actions">
          <button className="button button-small button-plain" onClick={() => {
            void navigator.clipboard.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); });
          }}>{copied ? "Copied" : "Copy link"}</button>
          <a className="button button-small button-plain" href={workerPath(talk.code)} target="_blank" rel="noreferrer">Join as a worker</a>
          <button className="button button-small button-plain" onClick={() => print()}>Print sign</button>
        </div>
      </aside>

      <main className="board-main">
        <div className="board-head">
          <div>
            <h1>{talk.title}</h1>
            <p>{[talk.place, formatDate(talk.startedAt)].filter(Boolean).join(" · ")}
              {talk.source === "simulated" && <span className="tag">Simulated Hedra run</span>}</p>
          </div>
          <p className="tally"><b>{signed}<span>/{crew.length}</span></b> signed off</p>
        </div>
        <div className="tape" role="progressbar" aria-label="Signed off" aria-valuemin={0} aria-valuemax={crew.length} aria-valuenow={signed}>
          <i style={{ width: `${crew.length ? (signed / crew.length) * 100 : 0}%` }} />
        </div>

        {error && <Notice tone="bad">{error}</Notice>}
        {waiting.length > 0 && (
          <p className="board-alert"><b>{waiting.map((member) => member.name).join(", ")}</b> missed the same question twice. Talk it through before they start.</p>
        )}

        {crew.length ? (
          <ul className="rows">
            {crew.map((member) => (
              <CrewRow key={member.id} member={member} questions={talk.questions.length} saying={saying.get(member.id)}
                onSettle={(as) => attempt(settle({ talkId, key, crewId: member.id as Id<"crew">, as }))} />
            ))}
          </ul>
        ) : (
          <div className="board-empty">
            <Yuzu className="board-empty-yuzu" />
            <div>
              <h2>{talk.practiceStarted ? "The practice crew is on its way" : "Nobody has scanned yet"}</h2>
              <p>{talk.practiceStarted
                ? "Five scripted workers. The real rule judges what they say."
                : "Point a phone at the code, or join as a worker in another tab. Their words show up here while they speak."}</p>
              {!talk.practiceStarted && sendPractice}
            </div>
          </div>
        )}
        {crew.length > 0 && !talk.practiceStarted && <p className="board-practice">{sendPractice}</p>}

        {talk.questions.length > 0 && (
          <section className="asked">
            <h2>What each answer has to include</h2>
            <ol>
              {talk.questions.map((question) => (
                <li key={question.text}>
                  <p>{question.text}</p>
                  <div>
                    <ul className="facts">{question.facts.map((fact) => <li key={fact} data-hit="yes">{fact}</li>)}</ul>
                    {question.inOrder && <p className="asked-order">in this order</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
    </div>
  );
}
