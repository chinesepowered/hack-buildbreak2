import { useAction, useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import { language } from "../../shared/languages";
import { replyClip } from "../../shared/samples";
import type { Span } from "../../shared/types";
import { Waiting } from "../App";
import { Yuzu } from "../art/Yuzu";
import { Brand, Marked, Notice, Sticker } from "../components/bits";
import { Player, type PlayerHandle } from "../components/Player";
import { formatTime, problem } from "../lib/format";
import { dropPass, makeKey, readPass, savePass } from "../lib/keys";
import { sound } from "../lib/sound";
import { strings } from "../lib/strings";
import { useMic } from "../lib/useMic";

/** What a worker sees after scanning the code: pick a language, watch, answer out loud. */
export function Worker({ code }: { code: string }) {
  const [token, setToken] = useState(() => readPass(code));
  const me = useQuery(api.crew.me, token ? { token } : "skip");
  const lobby = useQuery(api.talks.lobby, token ? "skip" : { code });

  useEffect(() => {
    // The talk they had joined is gone. Look the code up again in case it was reused.
    if (token && me === null) {
      dropPass(code);
      setToken(null);
    }
  }, [token, me, code]);

  if (token && me) return <Briefing me={me} token={token} />;
  if (lobby === undefined) return <Waiting />;
  if (!lobby || lobby.status !== "live") {
    return (
      <main className="plain-page">
        <Brand />
        <h1>No open talk with the code {code || "you entered"}</h1>
        <p>Codes stop working after two days. Ask your supervisor for today's.</p>
      </main>
    );
  }
  return <Join lobby={lobby} onJoined={(pass) => { savePass(code, pass); setToken(pass); }} />;
}

type Lobby = NonNullable<FunctionReturnType<typeof api.talks.lobby>>;

function Join({ lobby, onJoined }: { lobby: Lobby; onJoined: (token: string) => void }) {
  const join = useMutation(api.crew.join);
  const [lang, setLang] = useState<string>();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const say = strings(lang ?? "en");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!lang || busy) return;
    setBusy(true);
    setError(undefined);
    const token = makeKey();
    try {
      await join({ code: lobby.code, token, name, language: lang });
      onJoined(token);
    } catch (failure) {
      setError(problem(failure));
      setBusy(false);
    }
  };

  return (
    <main className="join" lang={lang}>
      <div className="join-top"><Yuzu className="join-yuzu" /></div>
      <div className="join-card">
        {!lang ? (
          <ul className="join-languages" aria-label="Choose your language">
            {lobby.languages.map(({ code, ready }) => (
              <li key={code}>
                <button lang={code} disabled={!ready} onClick={() => setLang(code)}>{language(code).native}</button>
              </li>
            ))}
          </ul>
        ) : (
          <form onSubmit={submit}>
            <h1>{lobby.languages.find((item) => item.code === lang)?.title}</h1>
            <label htmlFor="name">{say.name}</label>
            <input id="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} autoComplete="given-name" autoFocus required />
            <p className="hint">{say.nameHint}</p>
            {error && <Notice tone="bad">{error}</Notice>}
            <button className="button button-big" disabled={busy || !name.trim()}>{say.join}</button>
            <button type="button" className="quiet" onClick={() => setLang(undefined)}>{language(lang).native} ▾</button>
          </form>
        )}
      </div>
    </main>
  );
}

type Me = NonNullable<FunctionReturnType<typeof api.crew.me>>;
type Result = { next: "next" | "again" | "done" | "person"; transcript: string; hits: { label: string; spans: Span[] }[]; replay: string };
/** What Yuzu says about each result. */
const REPLY = { next: "good", again: "again", done: "done", person: "person" } as const;
type Stage = "ready" | "playing" | "answer" | "checking" | "result";

function Briefing({ me, token }: { me: Me; token: string }) {
  const { briefing, talk } = me;
  const say = strings(me.language);
  const player = useRef<PlayerHandle>(null);
  const move = useMutation(api.crew.move);
  const sendAnswer = useMutation(api.crew.answer);
  const [stage, setStage] = useState<Stage>("ready");
  const [index, setIndex] = useState(me.question);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState<string>();
  const [cue, setCue] = useState<string>();
  const [paused, setPaused] = useState(false);
  const [gloss, setGloss] = useState(false);
  const question = briefing.questions[index];
  const script = [...briefing.lines, ...briefing.questions];

  const ask = useCallback(async (at: number) => {
    setIndex(at);
    setResult(undefined);
    setStage("playing");
    if (await player.current?.play([briefing.questions[at].id])) {
      setStage("answer");
      void move({ token, to: "answering" }).catch(() => {});
    }
  }, [briefing.questions, move, token]);

  const begin = async () => {
    player.current?.unlock();
    for (const id of Object.values(REPLY)) {
      const clip = briefing.media.kind === "puppet" && replyClip(id, me.language);
      if (clip) void sound(clip.audio).catch(() => {});
    }
    setError(undefined);
    setStage("playing");
    void move({ token, to: "watching" }).catch(() => {});
    const resuming = me.question > 0 || me.misses > 0;
    const lines = resuming ? [briefing.questions[me.question].covers] : briefing.lines.map((line) => line.id);
    if (await player.current?.play(lines)) await ask(me.question);
  };

  const submit = async (transcript: string, by: "voice" | "typed") => {
    if (!transcript.trim()) {
      setError(say.nothing);
      return;
    }
    setError(undefined);
    setStage("checking");
    try {
      const judged = await sendAnswer({ token, questionId: question.id, transcript, by });
      setResult(judged);
      setStage("result");
      const clip = briefing.media.kind === "puppet" ? replyClip(REPLY[judged.next], me.language) : null;
      const minimum = new Promise((resolve) => setTimeout(resolve, 2300));
      await Promise.all([clip && player.current?.reply(clip), minimum]);
      if (judged.next === "next") await ask(index + 1);
      else if (judged.next === "again") {
        setStage("playing");
        setResult(undefined);
        if (await player.current?.play([judged.replay])) await ask(index);
      } else setStage("ready");
    } catch (failure) {
      setError(problem(failure, say.failed));
      setStage("answer");
    }
  };

  const settled = stage === "ready" && (me.status === "signed" || me.status === "needs_person");
  if (settled && me.status === "signed") return <SignedOff me={me} />;
  if (settled) {
    return (
      <main className="settled settled-person">
        <Yuzu className="settled-yuzu" />
        <h1>{say.person}</h1>
        <p>{say.stay}</p>
      </main>
    );
  }

  const spoken = script.findIndex((item) => item.id === cue);
  const panel =
    stage === "ready" ? (
      <div className="ready">
        <h1>{briefing.title}</h1>
        <button className="button button-big" onClick={begin}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5.500v13l11-6.500Z" fill="currentColor" /></svg>
          {me.question > 0 || me.misses > 0 ? say.resume : say.watch}
        </button>
      </div>
    ) : stage === "answer" || stage === "checking" ? (
      <Answer key={question.id + me.misses} token={token} lang={me.language} question={question} number={index + 1} of={briefing.questions.length}
        error={error} checking={stage === "checking"} onAnswer={submit} onError={setError} onHear={() => void ask(index)} />
    ) : stage === "result" && result ? (
      <div className={`verdict verdict-${result.next}`} role="status">
        <p className="verdict-label">{say.youSaid}</p>
        <p className="verdict-words"><Marked text={result.transcript} spans={result.hits.flatMap((hit) => hit.spans)} /></p>
        <p className="verdict-result">
          {result.next === "next" || result.next === "done" ? <><Sticker /> {say.good}</> : result.next === "again" ? say.again : say.person}
        </p>
      </div>
    ) : undefined;

  return (
    <main className="worker" lang={me.language}>
      <Player ref={player} media={briefing.media} timeline={briefing.timeline} script={script} scene={talk.scene}
        gloss={gloss} onCue={setCue} onStuck={() => setStage("ready")} panel={panel}>
        <div className="worker-bar">
          <div className="worker-progress" aria-hidden>
            {script.map((item, i) => <i key={item.id} data-state={i < spoken ? "done" : i === spoken ? "now" : undefined} />)}
          </div>
          <div className="worker-top">
            {talk.source === "simulated" && <span className="tag">Simulated</span>}
            {me.language !== "en" && (
              <button className="chip" aria-pressed={gloss} onClick={() => setGloss(!gloss)}>EN</button>
            )}
          </div>
        </div>
        {stage === "playing" && (
          <button className="stage-tap" aria-label={paused ? say.resume : "Pause"} onClick={() => {
            if (paused) player.current?.resume(); else player.current?.pause();
            setPaused(!paused);
          }}>
            {paused && <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5.500v13l11-6.500Z" fill="currentColor" /></svg>}
          </button>
        )}
      </Player>
    </main>
  );
}

type AnswerProps = {
  token: string; lang: string; question: Me["briefing"]["questions"][number]; number: number; of: number;
  error?: string; checking: boolean;
  onAnswer: (text: string, by: "voice" | "typed") => void; onError: (message: string | undefined) => void; onHear: () => void;
};

function Answer({ token, lang, question, number, of, error, checking, onAnswer, onError, onHear }: AnswerProps) {
  const say = strings(lang);
  const canListen = useQuery(api.speech.available);
  const getPass = useAction(api.speech.token);
  const showWords = useMutation(api.crew.say);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [words, setWords] = useState("");
  const sent = useRef(0);

  const mic = useMic({
    sendOnSilence: true,
    getPass: () => getPass({ caller: { as: "worker", token } }),
    onWords(text) {
      setWords(text);
      // The supervisor's board follows along, a few times a second.
      if (Date.now() - sent.current < 280) return;
      sent.current = Date.now();
      void showWords({ token, text }).catch(() => {});
    },
    onDone: (text) => onAnswer(text, "voice"),
    onProblem(kind, failure) {
      onError(kind === "blocked" ? say.blocked : problem(failure, say.failed));
      setTyping(true);
    },
  });
  const listening = mic.state !== "off";
  const mustType = typing || canListen === false;

  return (
    <div className="answer">
      <div className="answer-question">
        <p className="answer-count">{say.question(number, of)}</p>
        <h1>{question.text}</h1>
      </div>
      {error && !listening && <Notice tone="bad">{error}</Notice>}
      {mustType ? (
        <form onSubmit={(event) => { event.preventDefault(); onAnswer(typed, "typed"); }}>
          <label className="visually-hidden" htmlFor="typed">{say.typeHere}</label>
          <textarea id="typed" rows={2} placeholder={say.typeHere} value={typed} onChange={(event) => setTyped(event.target.value)} autoFocus />
          <button className="button button-big" disabled={checking || !typed.trim()}>{checking ? say.checking : say.send}</button>
        </form>
      ) : (
        <>
          <p className="answer-words" aria-live="polite">{words || (mic.queued ? say.queued : listening ? "…" : "")}</p>
          <button ref={mic.meter as never} className="mic" data-state={checking ? "finishing" : mic.state} disabled={checking || mic.state === "finishing" || mic.state === "opening"}
            onClick={() => {
              if (listening) return mic.finish();
              onError(undefined);
              setWords("");
              void mic.start();
            }}>
            <span className="mic-disc">
              {listening ? (
                <svg viewBox="0 0 24 24" aria-hidden><rect x="6.500" y="6.500" width="11" height="11" rx="2" fill="currentColor" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden><rect x="8.500" y="2.500" width="7" height="12" rx="3.500" fill="currentColor" /><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500V22" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" /></svg>
              )}
            </span>
            {checking || mic.state === "finishing" ? say.checking : listening ? `${say.listening} · ${say.send}` : say.tap}
          </button>
        </>
      )}
      <div className="answer-more">
        <button className="quiet" onClick={onHear} disabled={listening || checking}>{say.hearAgain}</button>
        {canListen && (
          <button className="quiet" disabled={listening || checking} onClick={() => { onError(undefined); setTyping(!typing); }}>
            {typing ? say.speak : say.type}
          </button>
        )}
      </div>
    </div>
  );
}

function SignedOff({ me }: { me: Me }) {
  const say = strings(me.language);
  return (
    <main className="settled settled-done" lang={me.language}>
      <div className="medal">
        <svg viewBox="0 0 300 300" aria-hidden>
          <defs>
            <path id="ring-top" d="M40 150a110 110 0 0 1 220 0" />
            <path id="ring-bottom" d="M20 150a130 130 0 0 0 260 0" />
          </defs>
          <circle cx="150" cy="150" r="147" fill="#fff" />
          <circle cx="150" cy="150" r="140" fill="#12804a" />
          <g fontFamily="Barlow Condensed" fontWeight="800" fontSize="29" letterSpacing="3.500" fill="#fff" textAnchor="middle">
            <text><textPath href="#ring-top" startOffset="50%">TOOLBOX TALK</textPath></text>
            <text><textPath href="#ring-bottom" startOffset="50%">{`★ ${me.talk.code} ★`}</textPath></text>
          </g>
        </svg>
        <div className="medal-face"><Yuzu /></div>
      </div>
      <h1>{say.signed}</h1>
      <p className="settled-name">{me.name}</p>
      <p>{me.briefing.title}<br />{me.signedAt ? formatTime(me.signedAt) : ""}</p>
      <p className="settled-show">{say.show}</p>
    </main>
  );
}
