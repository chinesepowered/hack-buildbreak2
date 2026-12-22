import type { Cue, Timeline, Word } from "../../shared/types";

/** 24 kHz mono is what Hedra Avatar needs to follow a voice, and keeps uploads small on a phone. */
export const RATE = 24_000;

export type SpokenLine = { id: string; text: string; samples: Float32Array };

const LEAD_MS = 250;
const BETWEEN_LINES_MS = 420;
const BEFORE_QUESTION_MS = 800;
const TAIL_MS = 500;

const toSamples = (ms: number) => Math.round((ms / 1000) * RATE);
const toMs = (samples: number) => Math.round((samples / RATE) * 1000);

/**
 * Joins one recording per line into a single track with natural pauses. Because every line is its
 * own recording, we know exactly where each one starts, so a worker who misses a question can be
 * shown just the part that covers it.
 */
export function stitch(lines: SpokenLine[], questionIds: Set<string>, lang: string): { samples: Float32Array<ArrayBuffer>; timeline: Timeline } {
  const parts: { at: number; samples: Float32Array }[] = [];
  const cues: Cue[] = [];
  let at = toSamples(LEAD_MS);
  lines.forEach((line, i) => {
    if (i > 0) at += toSamples(questionIds.has(line.id) ? BEFORE_QUESTION_MS : BETWEEN_LINES_MS);
    const spoken = trim(line.samples);
    parts.push({ at, samples: spoken });
    const start = toMs(at);
    const end = toMs(at + spoken.length);
    cues.push({ id: line.id, start, end, words: wordTimes(line.text, start, end, lang) });
    at += spoken.length;
  });
  const samples = new Float32Array(at + toSamples(TAIL_MS));
  for (const part of parts) samples.set(part.samples, part.at);
  return { samples, timeline: { duration: toMs(samples.length), cues } };
}

/** Cuts silence from both ends, so the pauses are ours and the same in every language. */
export function trim(samples: Float32Array): Float32Array {
  const size = toSamples(20);
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  const quiet = peak * 0.03;
  const loud = (from: number) => {
    for (let i = from; i < Math.min(from + size, samples.length); i++) if (Math.abs(samples[i]) > quiet) return true;
    return false;
  };
  let first = 0;
  while (first < samples.length && !loud(first)) first += size;
  let last = samples.length - size;
  while (last > first && !loud(last)) last -= size;
  return samples.subarray(Math.max(0, first - size * 2), Math.min(samples.length, last + size * 5));
}

/**
 * Estimates when each word is spoken, for the caption highlight. The voice model doesn't report word
 * times, so a line's length is shared out by how long each word takes to say.
 */
export function wordTimes(text: string, start: number, end: number, lang: string): Word[] {
  const pieces = [...new Intl.Segmenter(lang, { granularity: "word" }).segment(text)];
  const weights = pieces.map(({ segment, isWordLike }) =>
    isWordLike ? [...segment].length + 1.2 : /[.?!。？！…]/.test(segment) ? 5 : /[,;:，、；：]/.test(segment) ? 2.5 : 0,
  );
  // A line ends when the voice does, so its last pause doesn't count.
  for (let i = pieces.length - 1; i >= 0 && !pieces[i].isWordLike; i--) weights[i] = 0;
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const words: Word[] = [];
  let passed = 0;
  pieces.forEach(({ segment, index, isWordLike }, i) => {
    const from = start + ((end - start) * passed) / total;
    passed += weights[i];
    if (!isWordLike) return;
    words.push({ a: index, b: index + segment.length, s: Math.round(from), e: Math.round(start + ((end - start) * passed) / total) });
  });
  return words;
}

export function encodeWav(samples: Float32Array): Blob {
  const header = new DataView(new ArrayBuffer(44));
  const ascii = (at: number, word: string) => [...word].forEach((char, i) => header.setUint8(at + i, char.charCodeAt(0)));
  const bytes = samples.length * 2;
  ascii(0, "RIFF");
  header.setUint32(4, 36 + bytes, true);
  ascii(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, RATE, true);
  header.setUint32(28, RATE * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  ascii(36, "data");
  header.setUint32(40, bytes, true);
  const pcm = Int16Array.from(samples, (value) => Math.max(-1, Math.min(1, value)) * 32767);
  return new Blob([header, pcm], { type: "audio/wav" });
}

/** Any audio file to 24 kHz mono samples, using the browser's own decoder. */
export async function decode(file: Blob): Promise<Float32Array> {
  const context = new OfflineAudioContext(1, 1, RATE);
  const audio = await context.decodeAudioData(await file.arrayBuffer());
  if (audio.numberOfChannels === 1) return audio.getChannelData(0);
  const [left, right] = [audio.getChannelData(0), audio.getChannelData(1)];
  return left.map((value, i) => (value + right[i]) / 2);
}
