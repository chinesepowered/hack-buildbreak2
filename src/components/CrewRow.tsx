import { language } from "../../shared/languages";
import type { Span, Why } from "../../shared/types";
import { formatTime } from "../lib/format";
import { problems, wrongWords } from "../lib/reasons";
import { Marked, Sticker } from "./bits";

export type Answered = {
  transcript: string;
  by: "voice" | "typed";
  passed: boolean;
  hits: { point: string; en: string; spans: Span[] }[];
  missed: { point: string; en: string; why: Why; spans: Span[] }[];
  ruledOut: Span[];
};
export type CrewMember = {
  name: string;
  language: string;
  practice: boolean;
  status: "joined" | "watching" | "answering" | "needs_person" | "signed";
  question: number;
  signedAt: number | null;
  signedBy: "voice" | "typed" | "supervisor" | null;
  last: Answered | null;
};

const SIGNED_BY = { voice: "answered out loud", typed: "typed the answer", supervisor: "signed off in person" };

/** One worker on the board: what they are doing, what they said, and which facts it covered. */
export function CrewRow({ member, questions, saying, onSettle }: {
  member: CrewMember;
  questions: number;
  /** Their words this second, while they speak. */
  saying?: string;
  onSettle?: (as: "signed" | "again") => void;
}) {
  const { status, last } = member;
  const spoken = language(member.language);
  const passed = status === "signed" ? questions : member.question;
  return (
    <li className="row" data-status={status}>
      <div className="row-who">
        {status === "signed" ? <Sticker /> : <span className="row-initial" aria-hidden>{[...member.name][0]?.toUpperCase()}</span>}
        <div>
          <h3>{member.name}{member.practice && <span className="tag tag-soft">practice</span>}</h3>
          <p><span>{spoken.native}</span>{spoken.native !== spoken.english && <> · <span>{spoken.english}</span></>}</p>
        </div>
      </div>

      <div className="row-said">
        {saying ? (
          <p className="row-live" lang={member.language}>{saying}<i /></p>
        ) : status === "answering" ? (
          <p className="row-wait">Thinking about question {member.question + 1}…</p>
        ) : last ? (
          <>
            <p className="row-words"><Marked text={last.transcript} lang={member.language} spans={last.hits.flatMap((hit) => hit.spans)} wrong={wrongWords(last)} /></p>
            <ul className="facts">
              {last.hits.map((hit) => <li key={hit.point} data-hit="yes">{hit.en}</li>)}
              {problems(last).map((problem) => <li key={problem} data-hit="no">{problem}</li>)}
            </ul>
          </>
        ) : (
          <p className="row-wait">{status === "joined" ? "Just joined" : "Watching the talk"}</p>
        )}
      </div>

      <div className="row-state">
        <span className="dots" role="img" aria-label={`${passed} of ${questions} questions answered`}>
          {Array.from({ length: questions }, (_, i) => <i key={i} data-done={i < passed || undefined} />)}
        </span>
        <p>
          {status === "signed" && member.signedAt ? <><b>{formatTime(member.signedAt)}</b>{SIGNED_BY[member.signedBy ?? "voice"]}</>
            : status === "needs_person" ? <b>Needs a word in person</b>
            : status === "answering" ? <b>Answering</b>
            : status === "watching" ? <b>{last && !last.passed ? "Watching that part again" : "Watching"}</b>
            : <b>Joined</b>}
        </p>
        {status === "needs_person" && onSettle && (
          <div className="row-actions">
            <button className="button button-small" onClick={() => onSettle("signed")}>We talked, sign off</button>
            <button className="button button-small button-plain" onClick={() => onSettle("again")}>Let them try again</button>
          </div>
        )}
      </div>
    </li>
  );
}
