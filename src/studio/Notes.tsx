import { useAction, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { isSampleLang, LANGUAGES } from "../../shared/languages";
import { Scene } from "../art/Scene";
import { Notice } from "../components/bits";
import { problem } from "../lib/format";
import { useMic } from "../lib/useMic";
import { preparePhoto, type Photo } from "./photo";

export type NotesValue = { photo?: Photo; words: string; place: string; languages: string[] };

type Props = {
  simulated: boolean;
  value: NotesValue;
  onChange: (value: NotesValue) => void;
  /** Creates the draft on first use, because the microphone needs a talk to belong to. */
  getTalk: () => Promise<{ talkId: string; key: string }>;
  busy: boolean;
  onWrite: () => void;
};

export function Notes({ simulated, value, onChange, getTalk, busy, onWrite }: Props) {
  const [error, setError] = useState<string>();
  const picker = useRef<HTMLInputElement>(null);
  const before = useRef("");
  const canListen = useQuery(api.speech.available);
  const getPass = useAction(api.speech.token);
  const latest = useRef(value);
  latest.current = value;
  const set = (change: Partial<NotesValue>) => onChange({ ...latest.current, ...change });

  const mic = useMic({
    sendOnSilence: false,
    focus: "far-field",
    getPass: async () => getPass({ caller: { as: "supervisor", ...(await getTalk()) } }),
    onWords: (text) => set({ words: [before.current, text].filter(Boolean).join(" ") }),
    onDone: (text) => (text ? set({ words: [before.current, text].filter(Boolean).join(" ") }) : nothingSaid()),
    onProblem: (kind, failure) => {
      setError(kind === "blocked" ? "The microphone is blocked. Type what you want to say instead." : problem(failure, "The microphone stopped. Try again, or type it."));
      nothingSaid();
    },
  });
  /** The example steps aside for the visitor's own words, and comes back if there weren't any. */
  const nothingSaid = () => simulated && !latest.current.words && set({ words: EXAMPLE_WORDS });
  const listening = mic.state !== "off";

  const pick = async (file?: Blob) => {
    if (!file) return;
    setError(undefined);
    try {
      set({ photo: await preparePhoto(file) });
    } catch (failure) {
      setError((failure as Error).message);
    }
  };
  const toggle = (code: string) =>
    set({ languages: value.languages.includes(code) ? value.languages.filter((item) => item !== code) : [...value.languages, code] });

  const ready = (simulated || value.photo) && value.words.trim().length >= 20 && value.languages.length > 0 && !listening;

  return (
    <div className="notes">
      <section>
        <h2>Show the spot</h2>
        {simulated ? (
          <figure className="photo">
            <Scene id="trench" wide />
            <figcaption>The example site. With a Hedra key this would be your photo.</figcaption>
          </figure>
        ) : value.photo ? (
          <figure className="photo">
            <img src={value.photo.url} alt="The spot you photographed" />
            <figcaption><button className="quiet" onClick={() => picker.current?.click()}>Take another one</button></figcaption>
          </figure>
        ) : (
          <button className="photo photo-empty" onClick={() => picker.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); void pick(event.dataTransfer.files[0]); }}>
            <svg viewBox="0 0 48 48" aria-hidden><path d="M6 15h8l4-6h12l4 6h8v25H6Z" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinejoin="round" /><circle cx="24" cy="27" r="7.500" fill="none" stroke="currentColor" strokeWidth="3.500" /></svg>
            <b>Add a photo</b>
            <span>Just the place, with nobody in it</span>
          </button>
        )}
        <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
        {!simulated && !value.photo && (
          <button className="quiet" onClick={() => void fetch("/example-site.jpg").then((response) => response.blob()).then(pick)}>Use an example photo</button>
        )}
      </section>

      <section>
        <h2>Say what worries you</h2>
        <div className="say">
          <textarea aria-label="What worries you" rows={7} value={value.words} readOnly={listening}
            placeholder={listening ? undefined : "The dirt pile is too close to the edge. Keep everything two feet back…"}
            onChange={(event) => set({ words: event.target.value })} />
          {canListen && (
            <button ref={mic.meter as never} className="mic mic-side" data-state={mic.state} disabled={mic.state === "opening" || mic.state === "finishing"}
              onClick={() => {
                if (listening) return mic.finish();
                setError(undefined);
                before.current = simulated && value.words === EXAMPLE_WORDS ? "" : value.words.trim();
                set({ words: before.current });
                void mic.start();
              }}>
              <span className="mic-disc">
                {listening
                  ? <svg viewBox="0 0 24 24" aria-hidden><rect x="6.500" y="6.500" width="11" height="11" rx="2" fill="currentColor" /></svg>
                  : <svg viewBox="0 0 24 24" aria-hidden><rect x="8.500" y="2.500" width="7" height="12" rx="3.500" fill="currentColor" /><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500V22" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" /></svg>}
              </span>
              {mic.state === "finishing" ? "Finishing…" : listening ? (mic.queued ? "Recording, connecting…" : "Listening. Tap to stop") : "Say it out loud"}
            </button>
          )}
        </div>
        {simulated && <p className="hint">Try the microphone if you like. A simulated run always makes the prepared trench talk.</p>}
        <label className="field">Where is it? <span>Optional</span>
          <input value={value.place} maxLength={60} placeholder="East wall, gate 2" onChange={(event) => set({ place: event.target.value })} />
        </label>
      </section>

      <section className="notes-languages">
        <h2>What does your crew speak?</h2>
        <div className="chips" role="group" aria-label="Languages">
          {LANGUAGES.map(({ code, native, english }) => {
            const on = value.languages.includes(code);
            const off = (simulated && !isSampleLang(code)) || (!on && value.languages.length >= 6);
            return <button key={code} lang={code} title={english} aria-pressed={on} disabled={off} onClick={() => toggle(code)}>{native}</button>;
          })}
        </div>
      </section>

      <footer>
        {error && <Notice tone="bad">{error}</Notice>}
        <button className="button button-big" disabled={!ready || busy} onClick={onWrite}>{busy ? "Writing the talk…" : "Write the talk"}</button>
      </footer>
    </div>
  );
}

export const EXAMPLE_WORDS =
  "Okay, the trench by the east wall. The dirt pile is too close, keep everything two feet back. Nobody goes in until it's been checked, and we check it again if it rains. Stay near the ladder, and if you see a crack, get out first and then come find me.";
