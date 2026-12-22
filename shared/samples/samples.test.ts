import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SAMPLE_LANGUAGES } from "../languages";
import { reviewScript } from "../review";
import { RULE } from "../rule";
import { MOUTH_FPS } from "../types";
import { SAMPLE_IDS, SAMPLES, replyClip, samplePlayback, sampleScript } from ".";

const all = SAMPLE_IDS.flatMap((id) => SAMPLE_LANGUAGES.map((lang) => [id, lang] as const));

describe("built-in talks", () => {
  it.each(all)("%s in %s passes the same review as a new talk", (id, lang) => {
    expect(reviewScript(sampleScript(id, lang))).toEqual([]);
  });

  it.each(all)("%s in %s has a recording that matches its script", (id, lang) => {
    const script = sampleScript(id, lang);
    const { timeline, media } = samplePlayback(id, lang);
    const spoken = [...script.lines, ...script.questions];
    expect(timeline.cues.map((cue) => cue.id)).toEqual(spoken.map((item) => item.id));
    timeline.cues.forEach((cue, i) => {
      expect(cue.start).toBeLessThan(cue.end);
      expect(cue.start).toBeGreaterThanOrEqual(timeline.cues[i - 1]?.end ?? 0);
      expect(cue.words.length).toBeGreaterThan(0);
      for (const word of cue.words) expect(word.b).toBeLessThanOrEqual(spoken[i].text.length);
    });
    expect(media.mouth.length / MOUTH_FPS).toBeCloseTo(timeline.duration / 1000, 0);
    expect(readFileSync(`public${media.audio}`).length).toBeGreaterThan(50_000);
  });

  it("names the federal rule behind every safety line", () => {
    for (const id of SAMPLE_IDS) {
      for (const line of SAMPLES[id].lines) {
        if (line.id !== "hello") expect(line.source).toMatch(/^29 CFR 1926\./);
      }
    }
  });

  it("has a spoken reply for every result", () => {
    for (const lang of SAMPLE_LANGUAGES) {
      for (const id of ["good", "again", "done", "person"] as const) {
        expect(readFileSync(`public${replyClip(id, lang)!.audio}`).length).toBeGreaterThan(5_000);
      }
    }
  });
});

it("gives the sign-off rule a new version whenever it changes", () => {
  const hash = createHash("sha256");
  for (const file of RULE.files) hash.update(readFileSync(file));
  const now = hash.digest("hex");
  expect(now, `The rule changed. Raise the version in shared/rule.ts and set sha256 to ${now}`).toBe(RULE.sha256);
});
