import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkAnswer } from "../../shared/answerCheck";
import { reviewScript } from "../../shared/review";
import { sampleScript } from "../../shared/samples";
import { LANGUAGES, SAMPLE_LANGUAGES } from "../../shared/languages";
import type { Question } from "../../shared/types";
import { connect } from "./client";
import { fakeHedra, TRANSLATED, WRITTEN } from "./fakeHedra";
import { estimateCost, MODELS, YUZU_VOICE } from "./models";
import { AVATAR_PROMPT, scenePrompt } from "./prompts";
import { simulated } from "./simulated";
import { translateTalk, writeTalk } from "./write";

const PHOTO = "data:image/jpeg;base64,/9j/4AAQ";
const KEY = "sk_hedra_the_visitors_own_key";
const BACK = { items: [{ id: "ice", english: "There is ice next to dock two." }] };

function use(options: Partial<Parameters<typeof fakeHedra>[0]> = {}) {
  const hedra = fakeHedra({
    chat: ({ model, messages }) => (model === MODELS.writer ? WRITTEN : messages[0].content.startsWith("Translate each") ? BACK : TRANSLATED),
    ...options,
  });
  vi.stubGlobal("fetch", hedra.fetch);
  return hedra;
}
/** Runs the clock forward until the work is done, so nobody waits for polling, retries or pauses. */
async function soon<T>(work: Promise<T>): Promise<T> {
  let busy = true;
  const stop = () => void (busy = false);
  work.then(stop, stop);
  while (busy) await vi.advanceTimersByTimeAsync(100);
  return work;
}
beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the visitor's key", () => {
  it("is used once, for a one-hour token that can't manage the account", async () => {
    const hedra = use();
    const { engine, balance } = await connect(`  ${KEY} `);
    expect(balance).toBe(12.5);
    await writeTalk(engine, PHOTO, "Ice by dock two.");
    const [first, ...rest] = hedra.seen;
    expect(first).toMatchObject({ path: "/tokens", body: { ttl_seconds: 3600 } });
    expect(first.auth).toContain(KEY);
    expect(first.body.scopes.join()).not.toMatch(/manage/);
    expect(rest.length).toBeGreaterThan(1);
    expect(JSON.stringify(rest)).not.toContain(KEY);
  });

  it.each([
    [401, "Unknown key", /didn't accept that key/],
    [402, "Insufficient balance", /wallet doesn't have enough/],
    [403, "Missing scope keys:manage", /isn't allowed to do that.*keys:manage/],
    [429, "Slow down", /too many requests/],
  ])("explains a %i in plain words", async (status, message, expected) => {
    use({ refuse: { path: "/tokens", status, message } });
    await expect(soon(connect(KEY))).rejects.toThrow(expected);
  });

  it("explains being offline", async () => {
    vi.stubGlobal("fetch", async () => { throw new TypeError("Failed to fetch"); });
    await expect(soon(connect(KEY))).rejects.toThrow(/couldn't reach Hedra/);
  });
});

describe("writing a talk", () => {
  it("sends the photo and the supervisor's words, and gets a talk that passes its own test", async () => {
    const hedra = use();
    const { engine } = await connect(KEY);
    const { script, noticed } = await writeTalk(engine, PHOTO, "Ice by dock two. Chock the wheels.");
    const { body } = hedra.seen.at(-1)!;
    expect(body.model).toBe("glm-5.3");
    expect(body.messages[1].content).toEqual([
      { type: "text", text: expect.stringContaining("Ice by dock two. Chock the wheels.") },
      { type: "image_url", image_url: { url: PHOTO } },
    ]);
    expect(reviewScript(script)).toEqual([]);
    expect(noticed).toEqual(["The dock light is broken."]);
  });

  it("asks once more when a talk would sign off a wrong answer", async () => {
    const careless = structuredClone(WRITTEN);
    careless.questions[0].points[0].accept.push("middle");
    const answers = [careless, WRITTEN];
    const hedra = use({ chat: () => answers.shift()! });
    const { engine } = await connect(KEY);
    const { script } = await writeTalk(engine, PHOTO, "Ice by dock two.");
    const request = hedra.seen.at(-1)!.body;
    expect(request.messages.at(-1).content).toContain("would accept a wrong answer, “Straight through the middle.”");
    expect(request.messages[1].content[1].image_url.url).toBe(PHOTO);
    expect(reviewScript(script)).toEqual([]);
  });

  it("hands over the problems when the second try is no better", async () => {
    const careless = structuredClone(WRITTEN);
    careless.questions[0].points[0].accept.push("middle");
    use({ chat: () => careless });
    const { engine } = await connect(KEY);
    const { script } = await writeTalk(engine, PHOTO, "Ice by dock two.");
    expect(reviewScript(script)).toHaveLength(1);
  });

  it("stops at a photo with a person in it", async () => {
    use({ chat: () => ({ ...WRITTEN, people: true }) });
    const { engine } = await connect(KEY);
    await expect(writeTalk(engine, PHOTO, "Ice by dock two.")).rejects.toThrow(/person in this photo/);
  });
});

describe("translating a talk", () => {
  it("translates, then has it translated back without showing the original", async () => {
    const hedra = use();
    const { engine } = await connect(KEY);
    const { script: english } = await writeTalk(engine, PHOTO, "Ice by dock two.");
    const { script, back } = await translateTalk(engine, english, "es");
    expect(reviewScript(script)).toEqual([]);
    expect(script.lines[1].en).toBe(english.lines[1].text);
    expect(back.ice).toBe("There is ice next to dock two.");
    const blind = JSON.stringify(hedra.seen.at(-1)!.body.messages);
    expect(blind).toContain("Hay hielo junto al muelle dos");
    expect(blind).not.toContain("There's ice by dock two");
  });

  it("accepts the English words crews mix in", async () => {
    use();
    const { engine } = await connect(KEY);
    const { script: english } = await writeTalk(engine, PHOTO, "Ice by dock two.");
    const { script } = await translateTalk(engine, english, "es");
    expect(checkAnswer("Pongo los chocks", script.questions[1], "es").passed).toBe(true);
  });

  it("refuses a translation that lost a line", async () => {
    const short = { ...TRANSLATED, lines: TRANSLATED.lines.slice(0, 2) };
    use({ chat: ({ model }) => (model === MODELS.writer ? WRITTEN : short) });
    const { engine } = await connect(KEY);
    const { script: english } = await writeTalk(engine, PHOTO, "Ice by dock two.");
    await expect(translateTalk(engine, english, "es")).rejects.toThrow("The Spanish translation came back incomplete.");
  });
});

describe("filming", () => {
  const webhook = "https://demo.convex.site/api/hedra/1?s=2";

  it("sends jobs Hedra's own schemas accept, each with a webhook and a key against doubles", async () => {
    const hedra = use();
    const { engine } = await connect(KEY);
    const site = await engine.upload(new Blob(["photo"], { type: "image/jpeg" }), "site.jpg");
    const yuzu = await engine.upload(new Blob(["yuzu"], { type: "image/png" }), "yuzu.png");
    const drawn = await engine.submit({
      model: MODELS.scene, webhook, once: "scene-1",
      input: { prompt: scenePrompt("The wet loading dock"), images: [site, yuzu], aspect_ratio: "9:16", resolution: "1K" },
    });
    const { ref } = await soon(engine.finished(drawn));
    expect(ref).toEqual({ source: "asset", asset_id: `asset_${drawn}` });
    for (const { code } of LANGUAGES) {
      await engine.submit({
        model: MODELS.voice, webhook, once: `voice-${code}`,
        input: { text: "Hola", voice_id: YUZU_VOICE, language: code, stability: 0.6 },
      });
    }
    const audio = await engine.upload(new Blob(["wav"], { type: "audio/wav" }), "es.wav");
    await engine.submit({
      model: MODELS.avatar, webhook, once: "avatar-1",
      input: { prompt: AVATAR_PROMPT, aspect_ratio: "9:16", resolution: "540p", start_image: ref, audio },
    });
    expect(hedra.seen.at(-1)).toMatchObject({ path: "/models/hedra-avatar", once: "avatar-1", body: { webhook } });
  });

  it("leaves the webhook out on a laptop, where Hedra couldn't deliver it", async () => {
    const hedra = use();
    const { engine } = await connect(KEY);
    await engine.submit({ model: MODELS.voice, webhook: "http://127.0.0.1:3211/api/hedra/1", once: "a", input: { text: "Hi", voice_id: YUZU_VOICE } });
    expect(hedra.seen.at(-1)!.body).not.toHaveProperty("webhook");
  });

  it("passes on Hedra's reason when it turns a job down", async () => {
    use();
    const { engine } = await connect(KEY);
    await expect(engine.submit({ model: MODELS.avatar, webhook, once: "b", input: { prompt: "Hi" } })).rejects.toThrow(/aspect_ratio/);
  });
});

describe("the simulated run", () => {
  it("never makes a request and always returns the prepared talk", async () => {
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    const { script } = await soon(writeTalk(simulated, PHOTO, "Something else entirely."));
    const { script: spanish, back } = await soon(translateTalk(simulated, script, "es"));
    await simulated.finished(await simulated.submit({ model: MODELS.avatar, webhook: "", once: "c", input: {} }));
    expect(script.lines).toEqual(sampleScript("trench", "en").lines);
    expect(spanish.lines.map((line) => line.text)).toEqual(sampleScript("trench", "es").lines.map((line) => line.text));
    expect([...spanish.lines, ...spanish.questions].every((item) => back[item.id])).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });
});

it("keeps every phrase of the prepared talk, in every language it's in", async () => {
  const { script } = await soon(writeTalk(simulated, PHOTO, "Something else entirely."));
  for (const lang of SAMPLE_LANGUAGES) {
    const made = lang === "en" ? script : (await soon(translateTalk(simulated, script, lang))).script;
    expect(reviewScript(made), lang).toEqual([]);
    const phrases = (questions: Question[]) => questions.map((question) => question.points.map((point) => new Set(point.accept)));
    expect(phrases(made.questions), lang).toEqual(phrases(sampleScript("trench", lang).questions));
  }
});

it("estimates about a dollar for each language", () => {
  const one = estimateCost([sampleScript("trench", "es")]);
  expect(one).toBeGreaterThan(0.5);
  expect(one).toBeLessThan(1.5);
});
