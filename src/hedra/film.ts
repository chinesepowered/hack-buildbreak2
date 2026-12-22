import type { ConvexReactClient } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { Script, Timeline } from "../../shared/types";
import { makeKey } from "../lib/keys";
import { decode, encodeWav, stitch, type SpokenLine } from "./audio";
import { HedraProblem, type Engine, type Finished, type MediaRef } from "./engine";
import { MODELS, YUZU_VOICE } from "./models";
import { AVATAR_PROMPT, scenePrompt } from "./prompts";

export type Render = FunctionReturnType<typeof api.renders.list>[number];

type Options = {
  engine: Engine;
  db: ConvexReactClient;
  talkId: string;
  key: string;
  /** Where Hedra reports finished jobs. */
  site: string;
};

/** Hedra allows only so many requests at once, and a talk in six languages has over forty jobs. */
const AT_ONCE = 6;
/** How long a webhook may take before we fetch the result ourselves. None can reach a laptop. */
const webhookPatience = (site: string) => (site.startsWith("https://") ? 15_000 : 0);

/**
 * Films a talk. The browser submits every job with the visitor's own token, and Hedra reports each
 * result straight to our Convex backend, which saves the file and puts that language live. So once
 * the last job is submitted, the supervisor can close the page.
 */
export function createFilm({ engine, db, talkId, key, site }: Options) {
  const talk = { talkId, key };
  const queue = limiter(AT_ONCE);
  const recorded = new Map<string, Promise<Float32Array>>();
  let picture: MediaRef | undefined;

  async function run(
    job: { step: Render["step"]; model: string; input: Record<string, unknown>; language?: string; cue?: string; timeline?: Timeline },
  ): Promise<Finished & { renderId: Id<"renders"> }> {
    const { input, ...about } = job;
    const secret = makeKey();
    // The row exists before the job does, so even an instant webhook has somewhere to go.
    const renderId = await db.mutation(api.renders.begin, { ...talk, ...about, secret });
    try {
      const jobId = await engine.submit({
        model: job.model, input, once: renderId, webhook: `${site}/api/hedra/${renderId}?s=${secret}`,
      });
      await db.mutation(api.renders.submitted, { ...talk, renderId, jobId });
      const result = await engine.finished(jobId);
      if (engine.source === "simulated") await settled(renderId, 60_000);
      return { ...result, renderId };
    } catch (error) {
      const said = error instanceof HedraProblem ? error.message : "Something went wrong with this recording.";
      await db.mutation(api.renders.gaveUp, { ...talk, renderId, error: said }).catch(() => {});
      throw error;
    }
  }

  /** The row once our server has the result, or null if that takes longer than `patience`. */
  function settled(renderId: Id<"renders">, patience: number): Promise<Render | null> {
    return new Promise((resolve) => {
      const watch = db.watchQuery(api.renders.list, talk);
      const finish = (row: Render | null) => {
        clearTimeout(timer);
        stop();
        resolve(row);
      };
      const check = () => {
        const row = watch.localQueryResult()?.find((item) => item.id === renderId);
        if (row && (row.status === "done" || row.status === "failed")) finish(row);
      };
      const stop = watch.onUpdate(check);
      const timer = setTimeout(() => finish(null), patience);
      check();
    });
  }

  /** On a laptop the webhook can't arrive, so this page hands the file over instead. */
  async function makeSureItsSaved({ renderId, url }: { renderId: Id<"renders">; url: string | null }, file?: Blob) {
    if (engine.source === "simulated" || (await settled(renderId, webhookPatience(site)))) return;
    const blob = file ?? (url ? await download(url) : null);
    if (!blob) throw new HedraProblem("Hedra finished, but we couldn't fetch the file.");
    const target = await db.mutation(api.studio.photoUploadUrl, talk);
    const response = await fetch(target, { method: "POST", headers: { "content-type": blob.type }, body: blob });
    const { storageId } = (await response.json()) as { storageId: Id<"_storage"> };
    await db.mutation(api.renders.delivered, { ...talk, renderId, file: storageId });
  }

  async function download(url: string): Promise<Blob | null> {
    return fetch(url).then((response) => (response.ok ? response.blob() : null), () => null);
  }

  /** Puts Yuzu into the supervisor's photo. */
  async function drawScene(photo: Blob, yuzu: Blob, title: string): Promise<void> {
    picture = undefined;
    const images = await Promise.all([engine.upload(photo, "site.jpg"), engine.upload(yuzu, "yuzu.png")]);
    const result = await queue(() => run({
      step: "scene", model: MODELS.scene,
      input: { prompt: scenePrompt(title), images, aspect_ratio: "9:16", resolution: "1K" },
    }));
    picture = result.ref;
    await makeSureItsSaved(result);
  }

  async function speak(text: string, lang: string, cue: string): Promise<Float32Array> {
    const result = await queue(() => run({
      step: "voice", model: MODELS.voice, language: lang, cue,
      input: { text, voice_id: YUZU_VOICE, language: lang, stability: 0.6 },
    }));
    if (engine.source === "simulated") return new Float32Array(0);
    const file = (result.url && (await download(result.url))) || (await savedCopy(result.renderId));
    void makeSureItsSaved(result, file).catch(() => {});
    return decode(file);
  }

  async function savedCopy(renderId: Id<"renders">): Promise<Blob> {
    const url = (await settled(renderId, 60_000))?.url;
    const file = url && (await download(url));
    if (!file) throw new HedraProblem("We couldn't fetch one of the recordings from Hedra.");
    return file;
  }

  /** Voices every line, joins them, and films Yuzu saying it. Finished lines are kept for a retry. */
  async function filmLanguage(script: Script): Promise<void> {
    if (!picture) throw new HedraProblem("The picture isn't ready yet.");
    const lang = script.language;
    const spoken = await Promise.all([...script.lines, ...script.questions].map(async ({ id, text }): Promise<SpokenLine> => {
      const slot = `${lang}/${id}/${text}`;
      const recording = recorded.get(slot) ?? speak(text, lang, id);
      recorded.set(slot, recording);
      recording.catch(() => recorded.delete(slot));
      return { id, text, samples: await recording };
    }));

    let audio: MediaRef = { source: "url", url: "simulated:" };
    let timeline: Timeline | undefined;
    if (engine.source === "hedra") {
      const track = stitch(spoken, new Set(script.questions.map((question) => question.id)), lang);
      timeline = track.timeline;
      audio = await engine.upload(encodeWav(track.samples), `${lang}.wav`);
    }
    const result = await queue(() => run({
      step: "avatar", model: MODELS.avatar, language: lang, timeline,
      input: { prompt: AVATAR_PROMPT, aspect_ratio: "9:16", resolution: "540p", start_image: picture, audio },
    }));
    await makeSureItsSaved(result);
  }

  return { drawScene, filmLanguage };
}

export type Film = ReturnType<typeof createFilm>;

function limiter(max: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async <T>(work: () => Promise<T>): Promise<T> => {
    if (running >= max) await new Promise<void>((resolve) => waiting.push(resolve));
    else running++;
    try {
      return await work();
    } finally {
      // Hand the place straight to the next in line, so it can't be taken in between.
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
}
