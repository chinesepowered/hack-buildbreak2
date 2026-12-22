import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { checkAnswer } from "../../shared/answerCheck";
import { language, SAMPLE_LANGUAGES, type SampleLang } from "../../shared/languages";
import { samplePlayback, sampleScript, type SampleId } from "../../shared/samples";
import { Scene } from "../art/Scene";
import { Yuzu, type YuzuHandle } from "../art/Yuzu";
import { Brand, Marked, Notice } from "../components/bits";
import { CrewRow, type CrewMember } from "../components/CrewRow";
import { Caption } from "../components/Player";
import { follow } from "../lib/follow";
import { problem } from "../lib/format";
import { makeKey } from "../lib/keys";
import { boardPath, Link, navigate } from "../lib/route";

export function Home() {
  const start = useMutation(api.talks.start);
  const [opening, setOpening] = useState<SampleId>();
  const [error, setError] = useState<string>();

  const open = async (sample: SampleId) => {
    setOpening(sample);
    setError(undefined);
    const key = makeKey();
    try {
      const { talkId } = await start({ key, sample });
      navigate(boardPath(talkId, key));
    } catch (failure) {
      setError(problem(failure));
      setOpening(undefined);
    }
  };

  return (
    <div className="home">
      <header className="home-bar">
        <Brand />
        <nav>
          <a href="#rule">The sign-off rule</a>
          <a href="#how">How it works</a>
          <Link href="/new">Make your own</Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-words">
          <h1>The safety talk your whole crew understands</h1>
          <p>
            Take a photo of today's hazard and say what worries you. Yuzu explains it to each worker in
            their own language, then asks a question. They sign off by answering out loud.
          </p>
          <div className="hero-actions">
            <button className="button button-big" disabled={!!opening} onClick={() => open("trench")}>
              {opening === "trench" ? "Opening…" : "Try the trench talk"}
            </button>
            <button className="button button-big button-plain" disabled={!!opening} onClick={() => open("ladder")}>
              {opening === "ladder" ? "Opening…" : "Try the ladder talk"}
            </button>
          </div>
          {error && <Notice tone="bad">{error}</Notice>}
          <p className="hero-note">Free, no account. You get the supervisor's board, a code to scan, and a practice crew if you're on your own.</p>
        </div>
        <HeroYuzu />
      </section>

      <RuleTester />
      <HowItWorks />

      <section className="partners">
        <h2>Who does the work</h2>
        <dl>
          <div><dt>Hedra</dt><dd>Reads the photo, writes and translates the script, puts Yuzu on your site, gives him a voice and films him. It runs on your own Hedra key.</dd></div>
          <div><dt>AssemblyAI</dt><dd>Hears the supervisor describe the hazard and each worker's answer, live, on a noisy site. It also voices the built-in talks.</dd></div>
          <div><dt>Convex</dt><dd>Keeps every phone and the board in step, judges the answers, takes Hedra's results as they finish, and serves this site.</dd></div>
          <div><dt>Entire</dt><dd>Records the prompt behind each change to the sign-off rule, because a rule that clears people for work needs a history.</dd></div>
        </dl>
      </section>

      <footer className="home-foot">
        <p>
          Built for Build Break. The talks follow US federal rules (29 CFR 1926) and are examples, not legal advice. The translations
          haven't been checked by a professional translator.
        </p>
        <a href="https://github.com/chinesepowered/hack-buildbreak2">Source on GitHub</a>
      </footer>
    </div>
  );
}

const LINE = "edge";

/** Yuzu says one line in whichever language you tap. Until then the sign shows them in turn. */
function HeroYuzu() {
  const [lang, setLang] = useState<SampleLang>("en");
  const [speaking, setSpeaking] = useState(false);
  const [word, setWord] = useState(-1);
  const [touched, setTouched] = useState(false);
  const yuzu = useRef<YuzuHandle>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const run = useRef(0);

  useEffect(() => {
    if (touched) return;
    const timer = setInterval(() => {
      setLang((now) => SAMPLE_LANGUAGES[(SAMPLE_LANGUAGES.indexOf(now) + 1) % SAMPLE_LANGUAGES.length]);
    }, 3200);
    return () => clearInterval(timer);
  }, [touched]);
  useEffect(() => () => void run.current++, []);

  const line = sampleScript("trench", lang).lines.find((item) => item.id === LINE)!;
  const cue = samplePlayback("trench", lang).timeline.cues.find((item) => item.id === LINE)!;

  const speak = async (next: SampleLang) => {
    const mine = ++run.current;
    const target = audio.current!;
    const { media, timeline } = samplePlayback("trench", next);
    const spoken = timeline.cues.find((item) => item.id === LINE)!;
    setTouched(true);
    setLang(next);
    setWord(-1);
    setSpeaking(true);
    target.src = media.audio;
    try {
      await target.play(); // Start inside the tap, then jump to the line.
      target.currentTime = (spoken.start - 60) / 1000;
      await follow(target, {
        mouth: media.mouth,
        onMouth: (open) => yuzu.current?.setMouth(open),
        cue: spoken,
        onWord: setWord,
        done: () => run.current !== mine || target.ended || target.currentTime * 1000 > spoken.end + 120,
      });
    } catch {
      /* Another tap replaced this one. */
    }
    if (run.current !== mine) return;
    target.pause();
    setSpeaking(false);
    setWord(-1);
  };

  return (
    <div className="hero-yuzu">
      <div className="bubble" lang={lang} aria-live="off">
        <Caption line={line} cue={speaking ? cue : undefined} word={word} />
      </div>
      <Yuzu ref={yuzu} pose="wave" festive={new Date().getMonth() === 11} className="hero-capybara" label="Yuzu, a capybara in a white hard hat and an orange safety vest" />
      <div className="hero-languages" role="group" aria-label="Hear Yuzu say it">
        <p>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z" fill="currentColor" /><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          Hear him say it
        </p>
        {SAMPLE_LANGUAGES.map((code) => (
          <button key={code} lang={code} aria-pressed={lang === code} onClick={() => speak(code)}>
            {language(code).native}
          </button>
        ))}
      </div>
      <audio ref={audio} preload="none" />
    </div>
  );
}

const TRY: Record<SampleLang, string[]> = {
  en: ["I tell my supervisor.", "I get out, then I tell my supervisor.", "I don't get out. I call the foreman."],
  es: ["Le aviso a mi supervisor.", "Me salgo y le digo al mayordomo.", "No salgo, le aviso al jefe."],
  pt: ["Eu aviso o supervisor.", "Eu saio e aviso o encarregado.", "Não saio, aviso o supervisor."],
  vi: ["Tôi báo cho giám sát.", "Tôi ra ngoài trước, rồi báo cho giám sát.", "Tôi không ra ngoài, tôi báo cho sếp."],
  zh: ["我告诉主管。", "先出来，然后告诉主管。", "我不出来，告诉主管。"],
};

/** The same check the server runs, here to play with. */
function RuleTester() {
  const [lang, setLang] = useState<SampleLang>("en");
  const [answer, setAnswer] = useState(TRY.en[0]);
  const question = sampleScript("trench", lang).questions[1];
  const result = checkAnswer(answer, question.points, lang);

  return (
    <section className="rule" id="rule">
      <div className="rule-words">
        <h2>A signature only shows that someone held the pen</h2>
        <p>
          Crews start the day with a toolbox talk, then a sheet goes round. If the talk is in English and
          half the crew speaks something else, everyone still signs. OSHA expects
          training <a href="https://www.osha.gov/training/compliance">in a language workers understand</a>.
        </p>
        <p>
          Here, a question lists the facts an answer has to include. No AI model decides who passes: a
          supervisor can read the list, and the same answer always gets the same result. Try it.
        </p>
      </div>
      <div className="tester">
        <div className="tester-tabs" role="group" aria-label="Language">
          {SAMPLE_LANGUAGES.map((code) => (
            <button key={code} lang={code} aria-pressed={lang === code} onClick={() => { setLang(code); setAnswer(TRY[code][0]); }}>{language(code).native}</button>
          ))}
        </div>
        <p className="tester-question" lang={lang}>{question.text}</p>
        {lang !== "en" && <p className="tester-gloss">{question.en}</p>}
        <div className="tester-tries">
          {TRY[lang].map((text) => <button key={text} lang={lang} aria-pressed={answer === text} onClick={() => setAnswer(text)}>{text}</button>)}
        </div>
        <label className="visually-hidden" htmlFor="try">Your own answer</label>
        <input id="try" lang={lang} value={answer} onChange={(event) => setAnswer(event.target.value)} maxLength={200} />
        <div className="tester-result" data-passed={result.passed} aria-live="polite">
          <p className="tester-said"><Marked text={answer || "…"} lang={lang} spans={result.hits.flatMap((hit) => hit.spans)} /></p>
          <ul className="facts">
            {question.points.map((point) => (
              <li key={point.id} data-hit={result.missed.includes(point.id) ? "no" : "yes"}>{point.en}</li>
            ))}
          </ul>
          <p className="tester-verdict">
            {result.passed ? "Signed off."
              : result.missed.includes("get-out") ? "Not yet. They would still be standing in the trench, so Yuzu plays that part again."
              : "Not yet. Yuzu plays that part again and asks once more."}
          </p>
        </div>
      </div>
    </section>
  );
}

const EXAMPLE_CREW: CrewMember[] = [
  {
    name: "Luis", language: "es", practice: false, status: "signed", question: 1, signedBy: "voice",
    signedAt: new Date(2026, 11, 22, 7, 4).getTime(), last: judged("Me salgo y le digo al mayordomo.", "es", 1),
  },
  { name: "Minh", language: "vi", practice: false, status: "answering", question: 1, signedAt: null, signedBy: null, last: null },
  {
    name: "Dana", language: "en", practice: false, status: "needs_person", question: 1, signedAt: null, signedBy: null,
    last: judged("I tell my supervisor.", "en", 1),
  },
];

function judged(transcript: string, lang: SampleLang, question: number): CrewMember["last"] {
  const { points } = sampleScript("trench", lang).questions[question];
  const result = checkAnswer(transcript, points, lang);
  const en = (id: string) => points.find((point) => point.id === id)!.en;
  return {
    transcript, by: "voice", passed: result.passed,
    hits: result.hits.map((hit) => ({ ...hit, en: en(hit.point) })),
    missed: result.missed.map((point) => ({ point, en: en(point) })),
  };
}

function HowItWorks() {
  const spanish = sampleScript("trench", "es").lines.find((line) => line.id === LINE)!;
  const cue = samplePlayback("trench", "es").timeline.cues.find((item) => item.id === LINE)!;
  return (
    <section className="how" id="how">
      <h2>From a hazard to a signed crew</h2>
      <ol>
        <li className="how-make">
          <div className="how-text">
            <h3>Show it and say it</h3>
            <p>The supervisor photographs the spot and talks for twenty seconds. Hedra turns that into a short script and two questions. They read it and approve it before anything is filmed.</p>
          </div>
          <div className="how-photo">
            <Scene id="trench" wide className="how-scene" />
            <blockquote>“The dirt pile is too close. Keep everything two feet back. If you see a crack, get out first and then come find me.”</blockquote>
          </div>
        </li>
        <li className="how-watch">
          <div className="how-text">
            <h3>Everyone watches it their way</h3>
            <p>Workers scan a code, pick a language and get Yuzu on their own phone. No app, no account. At the end he asks two questions, and they answer out loud.</p>
          </div>
          <div className="phone" aria-hidden>
            <div className="player-stage" data-scene="trench">
              <Scene id="trench" focus={LINE} className="player-scene" />
              <Yuzu className="player-yuzu" />
            </div>
            <div className="player-panel" lang="es"><Caption line={spanish} cue={cue} word={11} /></div>
          </div>
        </li>
        <li className="how-board">
          <div className="how-text">
            <h3>You see who understood</h3>
            <p>Answers land on the board while people are still speaking, with the words that counted marked. Miss a point and Yuzu replays that part. Miss it twice and it's time for a conversation.</p>
          </div>
          <ul className="rows" aria-label="Example board">
            {EXAMPLE_CREW.map((member) => (
              <CrewRow key={member.name} member={member} questions={2} saying={member.name === "Minh" ? "Tôi ra ngoài trước, rồi" : undefined} />
            ))}
          </ul>
        </li>
      </ol>
      <p className="how-next"><Link href="/new" className="button button-big">Make your own talk</Link></p>
    </section>
  );
}
