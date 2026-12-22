// Records the built-in talks with AssemblyAI text to speech.
//
//   ASSEMBLYAI_API_KEY=... pnpm voices
//
// Writes public/audio/*.mp3 and shared/samples/voices.json (when each line starts, when each word
// is spoken, and how far open Yuzu's mouth is). Clips are cached in .cache/ so a small wording
// change only records the lines that changed.

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { SAMPLES, REPLIES } from "../shared/samples/content.ts";
import { SAMPLE_LANGUAGES, language } from "../shared/languages.ts";
import { MOUTH_FPS } from "../shared/types.ts";

const KEY = process.env.ASSEMBLYAI_API_KEY;
if (!KEY) throw new Error("Set ASSEMBLYAI_API_KEY first.");

const RATE = 24000;
const SPEECH_NAMES = { en: "english", es: "spanish", pt: "portuguese", vi: "vietnamese", zh: "chinese" };
const CACHE = new URL("../.cache/voices/", import.meta.url).pathname;
const AUDIO = new URL("../public/audio/", import.meta.url).pathname;
mkdirSync(CACHE, { recursive: true });
mkdirSync(AUDIO, { recursive: true });

const ms = (samples) => Math.round((samples / RATE) * 1000);
const samples = (milliseconds) => Math.round((milliseconds / 1000) * RATE);

async function speak(text, lang) {
  const voice = language(lang).voice;
  const id = createHash("sha256").update([voice, lang, text].join("|")).digest("hex").slice(0, 24);
  const file = CACHE + id + ".json";
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));

  for (let attempt = 1; ; attempt++) {
    const response = await fetch("https://tts.us.assemblyai.com/v1/speech/events", {
      method: "POST",
      headers: { authorization: KEY, "content-type": "application/json" },
      body: JSON.stringify({ text, voice_id: voice, language: SPEECH_NAMES[lang], sample_rate: RATE }),
    });
    if (!response.ok) {
      const body = (await response.text()).slice(0, 300);
      if ((response.status === 429 || response.status >= 500) && attempt < 5) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
        continue;
      }
      throw new Error(`AssemblyAI ${response.status}: ${body}`);
    }
    const events = (await response.text())
      .split(/\r?\n\r?\n/)
      .map((block) => block.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5)).join(""))
      .filter(Boolean)
      .map((data) => JSON.parse(data));
    const audio = Buffer.concat(events.filter((e) => e.type === "Audio").map((e) => Buffer.from(e.audio, "base64")));
    const words = events.filter((e) => e.type === "WordBoundaries").flatMap((e) =>
      e.words.map((w) => ({ word: w.word, start: w.start + e.audio_start_ms, end: w.end + e.audio_start_ms })));
    const failed = events.find((e) => e.type === "Error");
    if (failed || !audio.length) throw new Error(`No audio for "${text}": ${JSON.stringify(failed ?? events.at(-1))}`);
    if (!words.length && attempt < 5) continue; // Speech arrived without its word timings: try again.
    const clip = { text, voice, pcm: audio.toString("base64"), words };
    if (words.length) writeFileSync(file, JSON.stringify(clip));
    else console.warn(`No word timings for "${text}"`);
    return clip;
  }
}

/** Cuts the silence at both ends and brings every voice to the same loudness. */
function prepare(clip) {
  const raw = Buffer.from(clip.pcm, "base64");
  const pcm = new Float32Array(raw.length >> 1);
  for (let i = 0; i < pcm.length; i++) pcm[i] = raw.readInt16LE(i * 2) / 32768;

  const size = samples(20);
  const levels = [];
  for (let i = 0; i < pcm.length; i += size) levels.push(rms(pcm.subarray(i, i + size)));
  const loud = percentile(levels, 0.95);
  const speaking = levels.map((level) => level > loud * 0.06);
  const first = Math.max(0, speaking.indexOf(true) * size - samples(60));
  const last = Math.min(pcm.length, (speaking.lastIndexOf(true) + 1) * size + samples(120));

  const body = pcm.slice(first, last);
  const voiced = levels.filter((_, i) => speaking[i]);
  let gain = 0.12 / Math.sqrt(voiced.reduce((sum, level) => sum + level * level, 0) / voiced.length);
  const peak = body.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  gain = Math.min(gain, 0.92 / peak);
  for (let i = 0; i < body.length; i++) body[i] *= gain;

  const length = ms(body.length);
  const clamp = (value) => Math.min(length, Math.max(0, Math.round(value - ms(first))));
  let from = 0;
  const words = [];
  for (const { word, start, end } of clip.words) {
    const token = word.trim();
    if (!token) continue;
    let a = clip.text.indexOf(token, from);
    if (a < 0) {
      // The service may respell a word; keep the highlight moving through the original text.
      while (from < clip.text.length && /\s/.test(clip.text[from])) from++;
      a = from;
    }
    const b = Math.min(clip.text.length, a + token.length);
    if (b > a) words.push({ a, b, s: clamp(start), e: clamp(end) });
    from = b;
  }
  return { pcm: body, words };
}

const rms = (frame) => Math.sqrt(frame.reduce((sum, value) => sum + value * value, 0) / Math.max(1, frame.length));
const percentile = (values, p) => [...values].sort((x, y) => x - y)[Math.floor((values.length - 1) * p)];

/** One digit per frame: how far the mouth is open. */
function mouth(pcm) {
  const size = RATE / MOUTH_FPS;
  const levels = [];
  for (let i = 0; i < pcm.length; i += size) levels.push(rms(pcm.subarray(i, i + size)));
  const loud = percentile(levels.filter((level) => level > 0.01), 0.9) || 1;
  return levels.map((level) => Math.min(9, Math.round(9 * Math.pow(level / loud, 0.75)))).join("");
}

function save(name, pcm) {
  const raw = Buffer.alloc(pcm.length * 2);
  pcm.forEach((value, i) => raw.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(value * 32767))), i * 2));
  const result = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "s16le", "-ar", String(RATE),
    "-ac", "1", "-i", "pipe:0", "-codec:a", "libmp3lame", "-b:a", "64k", AUDIO + name], { input: raw });
  if (result.status !== 0) throw new Error(result.stderr.toString());
}

function join(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const all = new Float32Array(total);
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return all;
}

async function recordTalk(sample, lang) {
  const items = [...sample.lines, ...sample.questions].map((item) => ({ id: item.id, text: item.text[lang] }));
  const clips = await Promise.all(items.map((item) => speak(item.text, lang)));
  const parts = [new Float32Array(samples(250))];
  const cues = [];
  let at = samples(250);
  clips.forEach((clip, i) => {
    const { pcm, words } = prepare(clip);
    const start = ms(at);
    cues.push({
      id: items[i].id, start, end: ms(at + pcm.length),
      words: words.map((word) => ({ ...word, s: word.s + start, e: word.e + start })),
    });
    const gap = new Float32Array(samples(i + 1 < sample.lines.length ? 380 : 700));
    parts.push(pcm, gap);
    at += pcm.length + gap.length;
  });
  const pcm = join(parts);
  save(`${sample.id}-${lang}.mp3`, pcm);
  return { timeline: { duration: ms(pcm.length), cues }, mouth: mouth(pcm) };
}

const out = { talks: {}, replies: {} };
let characters = 0;
for (const sample of Object.values(SAMPLES)) {
  out.talks[sample.id] = {};
  for (const lang of SAMPLE_LANGUAGES) {
    const voiced = await recordTalk(sample, lang);
    out.talks[sample.id][lang] = voiced;
    characters += [...sample.lines, ...sample.questions].reduce((sum, item) => sum + item.text[lang].length, 0);
    console.log(`${sample.id} ${lang}: ${(voiced.timeline.duration / 1000).toFixed(1)} s, ${voiced.timeline.cues.reduce((n, c) => n + c.words.length, 0)} words`);
  }
}
for (const lang of SAMPLE_LANGUAGES) {
  out.replies[lang] = {};
  for (const id of Object.keys(REPLIES)) {
    const { pcm } = prepare(await speak(REPLIES[id][lang], lang));
    save(`reply-${id}-${lang}.mp3`, pcm);
    out.replies[lang][id] = { duration: ms(pcm.length), mouth: mouth(pcm) };
  }
}
writeFileSync(new URL("../shared/samples/voices.json", import.meta.url), JSON.stringify(out));
console.log(`${characters} characters of talks recorded.`);
