import { describe, expect, it } from "vitest";
import { encodeWav, RATE, stitch, trim, wordTimes } from "./audio";

/** A tone with silence around it, the way voice models return a line. */
function tone(ms: number, before = 300, after = 700) {
  const at = (value: number) => Math.round((value / 1000) * RATE);
  const samples = new Float32Array(at(before + ms + after));
  for (let i = at(before); i < at(before + ms); i++) samples[i] = 0.5 * Math.sin(i / 9);
  return samples;
}
const line = (id: string, text: string, ms: number) => ({ id, text, samples: tone(ms) });

describe("joining the lines", () => {
  const { samples, timeline } = stitch(
    [line("hello", "Hola, soy Yuzu.", 1000), line("edge", "Dos pies del borde.", 1500), line("q-far", "¿A qué distancia?", 900)],
    new Set(["q-far"]), "es",
  );
  const [hello, edge, question] = timeline.cues;

  it("puts each line where the timeline says it is", () => {
    for (const cue of timeline.cues) {
      const middle = Math.round((((cue.start + cue.end) / 2) / 1000) * RATE);
      expect(samples.slice(middle, middle + 200).some((value) => Math.abs(value) > 0.3)).toBe(true);
    }
    expect(timeline.duration).toBeCloseTo((samples.length / RATE) * 1000, -1);
  });

  it("leaves a longer pause before a question, and none of the voice model's own silence", () => {
    expect(edge.start - hello.end).toBe(420);
    expect(question.start - edge.end).toBe(800);
    expect(hello.end - hello.start).toBeLessThan(1200);
  });

  it("keeps quiet between lines", () => {
    const gap = Math.round(((edge.end + 300) / 1000) * RATE);
    expect(samples.slice(gap, gap + 2000).every((value) => value === 0)).toBe(true);
  });
});

it("doesn't cut into speech when trimming", () => {
  const spoken = trim(tone(1000));
  expect(spoken.length / RATE).toBeGreaterThan(1);
  expect(trim(new Float32Array(4800)).length).toBeLessThanOrEqual(4800);
});

describe("word times", () => {
  it.each([["es", "¿Ve ese montón de tierra? Dos pies."], ["zh", "看到那堆土了吗？土和工具离沟边至少两英尺。"], ["vi", "Đất cách mép hào ít nhất hai feet."]])("covers a line of %s in order", (lang, text) => {
    const words = wordTimes(text, 1000, 5000, lang);
    expect(words[0].s).toBe(1000);
    expect(words.at(-1)!.e).toBe(5000);
    words.forEach((word, i) => {
      expect(word.e).toBeGreaterThan(word.s);
      if (i) expect(word.s).toBeGreaterThanOrEqual(words[i - 1].e);
    });
    expect(text.slice(words[0].a, words[0].b).trim()).not.toBe("");
  });
});

it("writes a WAV file other tools can read", async () => {
  const bytes = new DataView(await encodeWav(new Float32Array([0, 1, -1, 2])).arrayBuffer());
  expect(bytes.byteLength).toBe(44 + 8);
  expect(bytes.getUint32(24, true)).toBe(RATE);
  expect([44, 46, 48, 50].map((at) => bytes.getInt16(at, true))).toEqual([0, 32767, -32767, 32767]);
});
