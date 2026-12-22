import { useConvex, useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { language } from "../../shared/languages";
import { reviewScript } from "../../shared/review";
import type { Script } from "../../shared/types";
import { Scene } from "../art/Scene";
import { Yuzu } from "../art/Yuzu";
import { Brand, Notice } from "../components/bits";
import { HedraProblem, type Engine } from "../hedra/engine";
import { createFilm, type Film } from "../hedra/film";
import { estimateCost } from "../hedra/models";
import { simulated as simulation } from "../hedra/simulated";
import { translateBack, translateTalk, writeTalk } from "../hedra/write";
import { problem } from "../lib/format";
import { makeKey } from "../lib/keys";
import { boardPath, Link } from "../lib/route";
import { Filming } from "../studio/Filming";
import { Languages, type TranslationState } from "../studio/Languages";
import { EXAMPLE_WORDS, Notes, type NotesValue } from "../studio/Notes";
import { Review } from "../studio/Review";
import { Start } from "../studio/Start";

const STEPS = ["Show and tell", "Check the talk", "Check the translations", "Film it"];
/** Which of the steps above each stage belongs to. */
const STEP_OF = { start: -1, notes: 0, writing: 0, english: 1, languages: 2, filming: 3 };

const SITE = import.meta.env.DEV
  ? (import.meta.env.VITE_CONVEX_SITE_URL as string)
  : (import.meta.env.VITE_CONVEX_URL as string).replace(".convex.cloud", ".convex.site");

const say = (error: unknown) => (error instanceof HedraProblem ? error.message : problem(error));

export default function Studio() {
  const db = useConvex();
  const open = useMutation(api.studio.open);
  const approve = useMutation(api.studio.approve);
  const [stage, setStage] = useState<keyof typeof STEP_OF>("start");
  const [engine, setEngine] = useState<Engine>();
  const [balance, setBalance] = useState<number | null>(null);
  const [notes, setNotes] = useState<NotesValue>({ words: "", place: "", languages: ["en", "es"] });
  const [english, setEnglish] = useState<Script>();
  const [noticed, setNoticed] = useState<string[]>([]);
  const [writingMs, setWritingMs] = useState(0);
  const [translations, setTranslations] = useState<Record<string, TranslationState>>({});
  const [picture, setPicture] = useState<"working" | "ready" | { error: string }>("working");
  const [failed, setFailed] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [talk, setTalk] = useState<{ talkId: string; key: string }>();
  const opening = useRef<Promise<{ talkId: string; key: string }>>(undefined);
  const film = useRef<Film>(undefined);
  const renders = useQuery(api.renders.list, talk ?? "skip") ?? [];

  const isSimulated = engine?.source === "simulated";
  const scripts = notes.languages.flatMap((lang) => {
    if (lang === "en") return english ? [english] : [];
    const item = translations[lang];
    return item?.state === "ready" ? [item.script] : [];
  });
  const cost = estimateCost(scripts);

  const begin = (next: Engine, funds: number | null) => {
    setEngine(next);
    setBalance(funds);
    setStage("notes");
    if (next.source === "simulated") setNotes({ words: EXAMPLE_WORDS, place: "East wall, 5 ft deep", languages: ["en", "es", "vi"] });
  };

  /** The draft, made on first use so that looking around leaves nothing behind. */
  const getTalk = () => {
    opening.current ??= (async () => {
      const key = makeKey();
      const { talkId } = await open({ key, source: engine!.source });
      film.current = createFilm({ engine: engine!, db, talkId, key, site: SITE });
      setTalk({ talkId, key });
      return { talkId, key };
    })();
    opening.current.catch(() => (opening.current = undefined));
    return opening.current;
  };

  const write = async (words: string) => {
    setStage("writing");
    setError(undefined);
    try {
      await getTalk();
      const draft = await writeTalk(engine!, notes.photo?.url ?? "", words);
      setEnglish(draft.script);
      setNoticed(draft.noticed);
      setWritingMs(draft.tookMs);
      setStage("english");
      if (picture !== "ready") void draw(draft.script.title);
    } catch (failure) {
      setError(say(failure));
      setStage(english ? "english" : "notes");
    }
  };

  /** Runs while the supervisor reads the script, so the picture is there when they finish. */
  const draw = async (title: string) => {
    setPicture("working");
    try {
      const yuzu = await (await fetch("/yuzu-reference.png")).blob();
      await film.current!.drawScene(notes.photo?.file ?? new Blob(), yuzu, title);
      setPicture("ready");
    } catch (failure) {
      setPicture({ error: say(failure) });
    }
  };

  const translate = (only?: string) => {
    setStage("languages");
    for (const lang of only ? [only] : notes.languages.filter((code) => code !== "en")) {
      setTranslations((all) => ({ ...all, [lang]: { state: "working" } }));
      translateTalk(engine!, english!, lang).then(
        (translation) => setTranslations((all) => ({ ...all, [lang]: { state: "ready", ...translation } })),
        (failure) => setTranslations((all) => ({ ...all, [lang]: { state: "failed", error: say(failure) } })),
      );
    }
  };

  const edited = useRef(new Set<string>());
  const checkAgain = async (lang: string) => {
    const item = translations[lang];
    if (item?.state !== "ready" || !edited.current.delete(lang)) return;
    const update = (change: Partial<TranslationState>) =>
      setTranslations((all) => ({ ...all, [lang]: { ...all[lang], ...change } as TranslationState }));
    update({ checking: true });
    await translateBack(engine!, item.script).then((back) => update({ back }), (failure) => setError(say(failure)));
    update({ checking: false });
  };

  const shoot = (script: Script) => {
    setFailed(({ [script.language]: _, ...rest }) => rest);
    film.current!.filmLanguage(script).catch((failure) => setFailed((all) => ({ ...all, [script.language]: say(failure) })));
  };
  const approveAndFilm = async () => {
    setError(undefined);
    try {
      await approve({ ...(await getTalk()), place: notes.place.trim() || undefined, scripts });
      setStage("filming");
      scripts.forEach(shoot);
    } catch (failure) {
      setError(say(failure));
    }
  };

  const problems = scripts.flatMap(reviewScript);
  const translating = Object.values(translations).some((item) => item.state !== "ready" || item.checking);
  const onlyEnglish = notes.languages.every((code) => code === "en");
  const canFilm = scripts.length === notes.languages.length && !problems.length && !translating && picture === "ready";
  const live = renders.some((render) => render.step === "avatar" && render.status === "done");
  const scene = renders.filter((render) => render.step === "scene" && render.url).at(-1);

  return (
    <div className="studio">
      <header className="board-bar">
        <Brand />
        {engine && (isSimulated ? <span className="tag">Simulated Hedra run</span> : balance !== null && <span>${balance.toFixed(2)} in your Hedra wallet</span>)}
      </header>

      {stage === "start" ? (
        <Start onKey={({ engine: real, balance: funds }) => begin(real, funds)} onSimulate={() => begin(simulation, null)} />
      ) : (
        <>
          {isSimulated && (
            <p className="simulated">This is a simulation. It shows the prepared trench talk, and nothing is sent to Hedra. Add your own Hedra key to make a real one.</p>
          )}
          <ol className="steps">
            {STEPS.map((name, i) => <li key={name} aria-current={STEP_OF[stage] === i ? "step" : undefined} data-done={i < STEP_OF[stage] || undefined}>{name}</li>)}
          </ol>
          {error && <Notice tone="bad">{error}</Notice>}

          {(stage === "notes" || (stage === "writing" && !english)) && (
            <>
              <Notes simulated={isSimulated} value={notes} onChange={setNotes} getTalk={getTalk} busy={stage === "writing"} onWrite={() => void write(notes.words)} />
              {stage === "writing" && <p className="working">{isSimulated ? "Pretending to look at the photo and write the talk…" : "Looking at your photo and writing the talk…"}</p>}
            </>
          )}

          {english && stage !== "notes" && (
            <div className="workbench">
              <aside>
                <figure className="still">
                  {isSimulated ? <><Scene id="trench" focus="edge" className="player-scene" /><Yuzu className="player-yuzu" /></>
                    : scene?.url ? <img src={scene.url} alt="Yuzu standing at the spot you photographed" />
                    : notes.photo && <img src={notes.photo.url} alt="" className="still-raw" />}
                  <figcaption>{picture === "working" ? "Putting Yuzu in the picture…" : picture === "ready" ? "This is where he'll stand." : picture.error}</figcaption>
                </figure>
                {picture !== "working" && !isSimulated && stage !== "filming" && (
                  <button className="quiet" onClick={() => void draw(english.title)}>Draw it again</button>
                )}
              </aside>
              <main>
                {(stage === "english" || stage === "writing") && (
                  <Review script={english} noticed={noticed} locked={isSimulated || stage === "writing"} onChange={setEnglish}
                    onAdd={(hazard) => {
                      const words = `${notes.words.trim()} Also mention this: ${hazard}`;
                      setNotes({ ...notes, words });
                      void write(words);
                    }} />
                )}
                {stage === "languages" && (
                  <Languages english={english} translations={translations} locked={isSimulated} onRetry={translate} onCheckAgain={(lang) => void checkAgain(lang)}
                    onChange={(lang, script) => {
                      edited.current.add(lang);
                      setTranslations((all) => ({ ...all, [lang]: { ...all[lang], script } as TranslationState }));
                    }} />
                )}
                {stage === "filming" && (
                  <Filming languages={notes.languages} renders={renders} lines={english.lines.length + english.questions.length} failed={failed}
                    simulated={isSimulated} writingMs={writingMs}
                    translatingMs={Object.values(translations).flatMap((item) => (item.state === "ready" ? [item.tookMs] : []))}
                    onRetry={(lang) => scripts.filter((script) => script.language === lang).forEach(shoot)} />
                )}

                {problems.length > 0 && (
                  <div className="notice notice-bad"><b>Fix this before it can go out</b><ul>{problems.map((item) => <li key={item}>{item}</li>)}</ul></div>
                )}
                <footer className="workbench-foot">
                  {stage === "writing" && <p className="working">Rewriting the talk…</p>}
                  {stage === "english" && !onlyEnglish && (
                    <button className="button button-big" disabled={problems.length > 0} onClick={() => translate()}>
                      Looks right. Translate it
                    </button>
                  )}
                  {((stage === "english" && onlyEnglish) || stage === "languages") && (
                    <>
                      <button className="button button-big" disabled={!canFilm} onClick={() => void approveAndFilm()}>Approve and film</button>
                      <p>{isSimulated ? "Free, because it's a simulation." : `About $${cost.toFixed(2)} on your Hedra account for ${scripts.map((script) => language(script.language).english).join(", ")}.`}
                        {balance !== null && cost > balance && " That's more than you have in your wallet."}</p>
                    </>
                  )}
                  {stage === "languages" && <button className="quiet" onClick={() => setStage("english")}>Back to the English</button>}
                  {stage === "filming" && talk && (live
                    ? <><Link className="button button-big" href={boardPath(talk.talkId, talk.key)}>Open the board</Link><p>Languages appear on the board as they finish.</p></>
                    : <p>The board opens when the first language is ready.</p>)}
                </footer>
              </main>
            </div>
          )}
        </>
      )}
    </div>
  );
}
