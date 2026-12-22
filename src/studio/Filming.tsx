import { language } from "../../shared/languages";
import type { Render } from "../hedra/film";
import { MODELS } from "../hedra/models";

const STATUS: Record<Render["status"], string> = { queued: "Waiting", running: "Working", saving: "Saving", done: "Done", failed: "Failed" };

type Props = {
  languages: string[];
  renders: Render[];
  /** Lines and questions per talk, so a language's progress is known from the start. */
  lines: number;
  failed: Record<string, string>;
  onRetry: (lang: string) => void;
} & ReceiptProps;

/** Live progress. Every row comes from Convex, which hears from Hedra directly. */
export function Filming({ languages, renders, lines, failed, onRetry, ...receipt }: Props) {
  return (
    <div className="filming">
      <ul className="reels">
        {languages.map((lang) => {
          const mine = renders.filter((render) => render.language === lang);
          const voiced = new Set(mine.filter((render) => render.step === "voice" && render.status === "done").map((render) => render.cue)).size;
          const film = mine.filter((render) => render.step === "avatar").at(-1);
          const live = film?.status === "done";
          const said = live ? "Ready for your crew"
            : failed[lang] ? failed[lang]
            : film ? "Filming"
            : voiced === lines ? "Joining the lines"
            : mine.length ? `Recording line ${voiced + 1} of ${lines}`
            : "Up next";
          return (
            <li key={lang} data-live={live || undefined} data-failed={(failed[lang] && !live) || undefined}>
              <h3 lang={lang}>{language(lang).native}</h3>
              <p>{said}</p>
              <span className="reel" aria-hidden>
                {Array.from({ length: lines }, (_, i) => <i key={i} data-done={i < voiced || live || undefined} />)}
                <i className="reel-film" data-done={live || undefined} data-now={(film && !live && !failed[lang]) || undefined} />
              </span>
              {failed[lang] && !live && <button className="button button-small" onClick={() => onRetry(lang)}>Try again</button>}
            </li>
          );
        })}
      </ul>
      <Receipt renders={renders} {...receipt} />
    </div>
  );
}

type ReceiptProps = {
  simulated: boolean;
  /** How long the writer took, then each translation with its check. */
  writingMs: number;
  translatingMs: number[];
};

/** Which model did what, and how long it really took. A simulated run shows no times. */
function Receipt({ renders, simulated, writingMs, translatingMs }: ReceiptProps & { renders: Render[] }) {
  const jobs = (step: Render["step"]) => {
    const rows = renders.filter((render) => render.step === step);
    const done = rows.filter((render) => render.status === "done");
    const working = rows.find((render) => render.status !== "done");
    return {
      progress: !rows.length ? "Up next" : rows.length > 1 ? `${done.length} of ${rows.length} done` : STATUS[(working ?? rows[0]).status],
      times: done.flatMap((render) => (typeof render.tookMs === "number" ? [render.tookMs] : [])),
    };
  };
  const translated = translatingMs.length;
  const steps = [
    { model: MODELS.writer, does: "Reads the photo and writes the talk", progress: "Done", times: [writingMs] },
    ...(translated ? [{
      model: MODELS.translator, does: "Translates it, then translates it back",
      progress: translated > 1 ? `${translated} of ${translated} done` : "Done", times: translatingMs,
    }] : []),
    { model: MODELS.scene, does: "Puts Yuzu in the picture", ...jobs("scene") },
    { model: MODELS.voice, does: "Speaks each line", ...jobs("voice") },
    { model: MODELS.avatar, does: "Films him saying it", ...jobs("avatar") },
  ];
  return (
    <table className="jobs">
      <caption>{simulated ? "What each Hedra model would do" : "What each Hedra model did"}</caption>
      <thead><tr><th>Model</th><th>Job</th><th>Progress{simulated && " (simulated)"}</th></tr></thead>
      <tbody>
        {steps.map(({ model, does, progress, times }) => (
          <tr key={model}>
            <td><code>{model}</code></td>
            <td>{does}</td>
            <td>{progress}{!simulated && times.length > 0 && `, ${(median(times) / 1000).toFixed(1)} s${times.length > 1 ? " each" : ""}`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
