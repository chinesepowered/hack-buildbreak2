import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sampleScript, samplePlayback } from "../shared/samples";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { newKey, setup, type Test } from "./test.setup";

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const utf8 = (text: string) => new TextEncoder().encode(text);

let signer: CryptoKeyPair;
beforeEach(async () => {
  vi.useFakeTimers();
  signer = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", signer.publicKey));
  vi.stubEnv("HEDRA_WEBHOOK_PUBLIC_KEY", btoa(String.fromCharCode(...raw)));
  vi.stubGlobal("fetch", vi.fn(async () => new Response(new Blob(["video bytes"], { type: "video/mp4" }))));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** Signs a delivery the way Hedra's webhook guide describes. */
async function deliver(
  t: Test,
  render: { renderId: string; secret: string },
  payload: object,
  { redelivery = "false", age = 0, tamper = false } = {},
) {
  const body = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000) - age);
  const id = (payload as { job_id: string }).job_id;
  const digest = hex(await crypto.subtle.digest("SHA-256", utf8(body)));
  const signed = [timestamp, id, "job.completed", redelivery, digest].join("\n");
  const signature = hex(await crypto.subtle.sign({ name: "Ed25519" }, signer.privateKey, utf8(signed)));
  return t.fetch(`/hedra/${render.renderId}?s=${render.secret}`, {
    method: "POST",
    headers: {
      "x-hedra-webhook-timestamp": timestamp,
      "x-hedra-webhook-id": id,
      "x-hedra-webhook-event": "job.completed",
      "x-hedra-webhook-redelivery": redelivery,
      "x-hedra-webhook-signature": signature,
    },
    body: tamper ? body.replace("COMPLETED", "COMPLETED ") : body,
  });
}
const finished = (job: string) => ({
  job_id: job, model: "hedra-avatar", status: "COMPLETED", metrics: { processing_time_ms: 6314 },
  outputs: [{ status: "COMPLETED", url: "https://files.hedra.test/yuzu.mp4", content_type: "video/mp4" }],
});

async function approvedTalk(t: Test, source: "hedra" | "simulated" = "hedra") {
  const key = newKey();
  const { talkId } = await t.mutation(api.studio.open, { key, source });
  await t.mutation(api.studio.approve, {
    talkId, key, scripts: [sampleScript("ladder", "en"), sampleScript("ladder", "es")],
  });
  return { talkId, key };
}
async function avatarJob(t: Test, talk: { talkId: string; key: string }, jobId: string) {
  const secret = newKey();
  const renderId: Id<"renders"> = await t.mutation(api.renders.begin, {
    ...talk, secret, step: "avatar", model: "hedra-avatar", language: "es",
    timeline: samplePlayback("ladder", "es").timeline,
  });
  await t.mutation(api.renders.submitted, { ...talk, renderId, jobId });
  return { renderId, secret };
}
const status = async (t: Test, talk: { talkId: string; key: string }) => (await t.query(api.renders.list, talk))[0].status;

describe("Hedra webhooks", () => {
  it("puts a finished video live without the supervisor's page being open", async () => {
    const t = setup();
    const talk = await approvedTalk(t);
    expect((await t.query(api.talks.board, talk))!.talk.status).toBe("draft");
    const render = await avatarJob(t, talk, "job_1");
    expect((await deliver(t, render, finished("job_1"))).status).toBe(200);
    expect(await status(t, talk)).toBe("saving");
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect((await t.query(api.renders.list, talk))[0]).toMatchObject({ status: "done", tookMs: 6314 });
    const board = (await t.query(api.talks.board, talk))!;
    expect(board.talk.status).toBe("live");
    expect(board.talk.languages).toMatchObject([{ code: "en", ready: false }, { code: "es", ready: true }]);

    const token = newKey();
    await t.mutation(api.crew.join, { code: board.talk.code, token, name: "Ana", language: "es" });
    expect((await t.query(api.crew.me, { token }))?.briefing.media.kind).toBe("video");
  });

  it("refuses forged, altered and old deliveries", async () => {
    const t = setup();
    const talk = await approvedTalk(t);
    const render = await avatarJob(t, talk, "job_1");
    expect((await deliver(t, render, finished("job_1"), { tamper: true })).status).toBe(401);
    expect((await deliver(t, render, finished("job_1"), { age: 301 })).status).toBe(401);
    expect((await t.fetch(`/hedra/${render.renderId}?s=${render.secret}`, { method: "POST", body: "{}" })).status).toBe(401);
    expect(await status(t, talk)).toBe("running");
  });

  it("refuses another Hedra customer's job, even though its signature is real", async () => {
    const t = setup();
    const talk = await approvedTalk(t);
    const render = await avatarJob(t, talk, "job_1");
    expect((await deliver(t, { ...render, secret: newKey() }, finished("job_1"))).status).toBe(403);
    expect((await deliver(t, render, finished("job_of_someone_else"))).status).toBe(403);
    expect(await status(t, talk)).toBe("running");
  });

  it("downloads once however often the same delivery arrives", async () => {
    const t = setup();
    const talk = await approvedTalk(t);
    const render = await avatarJob(t, talk, "job_1");
    for (let i = 0; i < 3; i++) await deliver(t, render, finished("job_1"));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    await deliver(t, render, finished("job_1"));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("records why a job failed, and accepts it if Hedra sends it again", async () => {
    const t = setup();
    const talk = await approvedTalk(t);
    const render = await avatarJob(t, talk, "job_1");
    await deliver(t, render, { job_id: "job_1", status: "FAILED", outputs: [], error: { message: "Out of credit" } });
    expect((await t.query(api.renders.list, talk))[0]).toMatchObject({ status: "failed", error: "Out of credit" });
    await deliver(t, render, finished("job_1"), { redelivery: "true" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await status(t, talk)).toBe("done");
  });

  it("tries the download again, then says what went wrong", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 503 })));
    const t = setup();
    const talk = await approvedTalk(t);
    await deliver(t, await avatarJob(t, talk, "job_1"), finished("job_1"));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(fetch).toHaveBeenCalledTimes(4);
    expect((await t.query(api.renders.list, talk))[0]).toMatchObject({
      status: "failed", error: "We couldn't download the finished file from Hedra.",
    });
  });
});

describe("approving a script", () => {
  it("refuses a question whose wrong answer would pass", async () => {
    const t = setup();
    const key = newKey();
    const { talkId } = await t.mutation(api.studio.open, { key, source: "hedra" });
    const script = sampleScript("trench", "en");
    script.questions[1].points = [script.questions[1].points[1]]; // Only "tell the supervisor" is left.
    await expect(t.mutation(api.studio.approve, { talkId, key, scripts: [script] })).rejects.toThrow(
      "would accept a wrong answer",
    );
  });

  it("won't record a video whose lines don't match the approved script", async () => {
    const t = setup();
    const talk = await approvedTalk(t);
    await expect(
      t.mutation(api.renders.begin, {
        ...talk, secret: newKey(), step: "avatar", model: "hedra-avatar", language: "es",
        timeline: samplePlayback("trench", "es").timeline,
      }),
    ).rejects.toThrow("doesn't match the script");
  });
});

describe("simulated runs", () => {
  it("only ever carry the prepared example, and never call Hedra", async () => {
    const t = setup();
    const talk = await approvedTalk(t, "simulated"); // The browser sent the ladder script.
    const board = (await t.query(api.talks.board, talk))!;
    expect(board.talk).toMatchObject({ source: "simulated", title: "The trench by the east wall" });
    await avatarJob(t, talk, "simulated_1");
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await t.query(api.talks.board, talk))!.talk.status).toBe("live");
    expect(fetch).not.toHaveBeenCalled();
  });
});
