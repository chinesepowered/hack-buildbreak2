import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import { joinTalk, newKey, openTalk, setup } from "./test.setup";

const KEY = "test-speech-key-that-must-stay-on-the-server";
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
function mockAssemblyAI() {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubEnv("ASSEMBLYAI_API_KEY", KEY);
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Response.json({ token: "one-minute-pass" });
  }));
  return calls;
}

describe("speech passes", () => {
  it("gives a worker one short streaming pass and keeps our key", async () => {
    const calls = mockAssemblyAI();
    const t = setup();
    const { code } = await openTalk(t);
    const pass = await t.action(api.speech.token, { caller: { as: "worker", token: await joinTalk(t, code) } });
    expect(pass).toMatchObject({ token: "one-minute-pass", languages: ["es"], seconds: 60 });
    expect(JSON.stringify(pass)).not.toContain(KEY);
    expect(calls).toHaveLength(1);
    expect(JSON.parse(calls[0].init.body as string)).toEqual({
      product: "streaming", expires_in_seconds: 60, max_session_duration_seconds: 60,
      access: { tts: { enabled: false }, speech_to_speech: { enabled: false }, llm_gateway: { enabled: false } },
    });
  });

  it("hints vocabulary from the talk, but never the accepted answers", async () => {
    mockAssemblyAI();
    const t = setup();
    const { code } = await openTalk(t);
    const { keyterms } = await t.action(api.speech.token, { caller: { as: "worker", token: await joinTalk(t, code) } });
    expect(keyterms).toContain("herramientas");
    expect(keyterms.some((term) => /dos pies|capataz|mayordomo/.test(term))).toBe(false);
  });

  it("keeps a whole crew inside AssemblyAI's five new sessions a minute", async () => {
    const calls = mockAssemblyAI();
    vi.useFakeTimers({ now: new Date("2026-12-22T15:00:00Z"), shouldAdvanceTime: true });
    const t = setup();
    const { code } = await openTalk(t);
    const token = await joinTalk(t, code);
    const starts: number[] = [];
    const listen = () => t.action(api.speech.token, { caller: { as: "worker", token } }).then(() => starts.push(Date.now()));

    for (let i = 0; i < 5; i++) {
      await listen();
      await vi.advanceTimersByTimeAsync(4000);
    }
    // The sixth has to wait until a minute after the first, and gets its pass then without asking again.
    const sixth = listen();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(calls).toHaveLength(5);
    await vi.advanceTimersByTimeAsync(12_000);
    await sixth;
    expect(calls).toHaveLength(6);
    expect(starts[5] - starts[0]).toBeGreaterThan(60_000);
  });

  it("asks people to type when the wait would be too long", async () => {
    mockAssemblyAI();
    const t = setup();
    const { code } = await openTalk(t);
    const token = await joinTalk(t, code);
    for (let i = 0; i < 5; i++) await t.action(api.speech.token, { caller: { as: "worker", token } });
    await expect(t.action(api.speech.token, { caller: { as: "worker", token } })).rejects.toThrow("Type your answer");
  });

  it("refuses strangers, and stops one talk from using up everyone's minutes", async () => {
    const calls = mockAssemblyAI();
    vi.stubEnv("ASSEMBLYAI_SESSIONS_PER_MINUTE", "200");
    const t = setup();
    const { talkId, key, code } = await openTalk(t);
    await expect(t.action(api.speech.token, { caller: { as: "worker", token: newKey() } })).rejects.toThrow();
    await expect(
      t.action(api.speech.token, { caller: { as: "supervisor", talkId, key: newKey() } }),
    ).rejects.toThrow();
    expect(calls).toHaveLength(0);

    const token = await joinTalk(t, code);
    for (let i = 0; i < 40; i++) await t.action(api.speech.token, { caller: { as: "worker", token } });
    await expect(t.action(api.speech.token, { caller: { as: "worker", token } })).rejects.toThrow();
    expect(await t.action(api.speech.token, { caller: { as: "worker", token: await joinTalk(t, (await openTalk(t)).code) } })).toBeTruthy();
    void key;
  });

  it("says to type when there is no speech key", async () => {
    vi.stubEnv("ASSEMBLYAI_API_KEY", "");
    const t = setup();
    const { code } = await openTalk(t);
    await expect(
      t.action(api.speech.token, { caller: { as: "worker", token: await joinTalk(t, code) } }),
    ).rejects.toThrow("Type your answer");
  });
});
