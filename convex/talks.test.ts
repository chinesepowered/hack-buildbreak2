import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { joinTalk, newKey, openTalk, setup } from "./test.setup";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("who can see what", () => {
  it("opens the board only with that talk's key", async () => {
    const t = setup();
    const mine = await openTalk(t);
    const theirs = await openTalk(t);
    expect((await t.query(api.talks.board, pick(mine)))?.talk.title).toBe("The trench by the east wall");
    expect(await t.query(api.talks.board, { talkId: mine.talkId, key: theirs.key })).toBeNull();
    expect(await t.query(api.talks.board, { talkId: mine.talkId, key: "short" })).toBeNull();
    expect(await t.query(api.talks.board, { talkId: "nonsense", key: mine.key })).toBeNull();
    expect(await t.query(api.talks.record, { talkId: mine.talkId, key: theirs.key })).toBeNull();
    expect(await t.query(api.talks.heard, { talkId: mine.talkId, key: theirs.key })).toEqual([]);
  });

  it("never stores a key or a worker's token as written", async () => {
    const t = setup();
    const { key, code } = await openTalk(t);
    const token = await joinTalk(t, code);
    const everything = await t.run(async (ctx) =>
      JSON.stringify([await ctx.db.query("talks").take(9), await ctx.db.query("crew").take(9)]),
    );
    expect(everything).not.toContain(key);
    expect(everything).not.toContain(token);
  });

  it("shows a stranger with the code the languages, but nobody's name", async () => {
    const t = setup();
    const { code } = await openTalk(t);
    await joinTalk(t, code, "es", "Rosa Delgado");
    const lobby = await t.query(api.talks.lobby, { code: code.toLowerCase() });
    expect(lobby?.languages.map((l) => l.code)).toEqual(["en", "es", "pt", "vi", "zh"]);
    expect(JSON.stringify(lobby)).not.toContain("Rosa");
    expect(await t.query(api.talks.lobby, { code: "ZZZZZZ" })).toBeNull();
  });

  it("does not send a worker's phone the facts or phrases it is checked against", async () => {
    const t = setup();
    const { code } = await openTalk(t);
    const view = await t.query(api.crew.me, { token: await joinTalk(t, code) });
    expect(view?.briefing.questions).toEqual([
      expect.objectContaining({ id: "how-far", facts: 1 }),
      expect.objectContaining({ id: "see-crack", facts: 2 }),
    ]);
    for (const question of view!.briefing.questions) {
      expect(Object.keys(question).sort()).toEqual(["covers", "en", "facts", "id", "text"]);
    }
  });
});

describe("signing off", () => {
  it("signs a worker who answers both questions, and keeps their words", async () => {
    const t = setup();
    const talk = await openTalk(t);
    const token = await joinTalk(t, talk.code);
    await t.mutation(api.crew.move, { token, to: "answering" });
    await t.mutation(api.crew.say, { token, text: "A dos" });
    expect(await t.query(api.talks.heard, pick(talk))).toEqual([expect.objectContaining({ text: "A dos" })]);

    const first = await t.mutation(api.crew.answer, {
      token, questionId: "how-far", transcript: "A dos pies del borde.", by: "voice",
    });
    expect(first).toMatchObject({ next: "next", hits: [{ label: "Por lo menos dos pies" }] });
    expect(await t.query(api.talks.heard, pick(talk))).toEqual([]);

    const second = await t.mutation(api.crew.answer, {
      token, questionId: "see-crack", transcript: "Me salgo y le digo al mayordomo.", by: "voice",
    });
    expect(second.next).toBe("done");

    const board = await t.query(api.talks.board, pick(talk));
    expect(board?.crew[0]).toMatchObject({
      name: "Rosa", status: "signed", signedBy: "voice",
      last: { passed: true, hits: [{ en: "Get out first" }, { en: "Tell the supervisor" }], missed: [] },
    });
    const record = await t.query(api.talks.record, pick(talk));
    expect(record?.crew[0].answers.map((a) => a.transcript)).toEqual([
      "A dos pies del borde.", "Me salgo y le digo al mayordomo.",
    ]);
  });

  it("replays the right part after a miss, then asks for a person", async () => {
    const t = setup();
    const talk = await openTalk(t);
    const token = await joinTalk(t, talk.code, "vi", "Lan");
    await t.mutation(api.crew.answer, { token, questionId: "how-far", transcript: "Hai feet.", by: "voice" });
    const say = () =>
      t.mutation(api.crew.answer, { token, questionId: "see-crack", transcript: "Tôi báo cho giám sát.", by: "voice" });
    expect(await say()).toMatchObject({ next: "again", replay: "out", hits: [{ label: "Báo cho giám sát" }] });
    expect(await say()).toMatchObject({ next: "person" });
    await expect(say()).rejects.toThrow("already answered");

    const [lan] = (await t.query(api.talks.board, pick(talk)))!.crew;
    expect(lan).toMatchObject({ status: "needs_person", last: { missed: [{ en: "Get out first" }] } });

    const other = await openTalk(t);
    await expect(
      t.mutation(api.crew.settle, { talkId: other.talkId, key: other.key, crewId: lan.id, as: "signed" }),
    ).rejects.toThrow("isn't in this talk");
    await t.mutation(api.crew.settle, { ...pick(talk), crewId: lan.id, as: "signed" });
    expect((await t.query(api.talks.board, pick(talk)))!.crew[0]).toMatchObject({ status: "signed", signedBy: "supervisor" });
  });

  it("lets a supervisor give someone another try", async () => {
    const t = setup();
    const talk = await openTalk(t);
    const token = await joinTalk(t, talk.code, "en", "Sam");
    const say = (transcript: string) =>
      t.mutation(api.crew.answer, { token, questionId: "how-far", transcript, by: "typed" });
    await say("one foot");
    expect((await say("a foot and a half")).next).toBe("person");
    const crewId = (await t.query(api.talks.board, pick(talk)))!.crew[0].id;
    await t.mutation(api.crew.settle, { ...pick(talk), crewId, as: "again" });
    expect((await say("two feet")).next).toBe("next");
  });

  it("turns away empty names, unknown languages and wrong codes", async () => {
    const t = setup();
    const { code } = await openTalk(t);
    const join = (over: object) =>
      t.mutation(api.crew.join, { code, token: newKey(), name: "Ana", language: "pt", ...over });
    await expect(join({ name: "   " })).rejects.toThrow("Write your name");
    await expect(join({ language: "fr" })).rejects.toThrow("isn't ready");
    await expect(join({ code: "NOPE22" })).rejects.toThrow("isn't open");
  });

  it("treats a double tap on Join as one person", async () => {
    const t = setup();
    const talk = await openTalk(t);
    const token = newKey();
    const args = { code: talk.code, token, name: "Ana", language: "pt" };
    await t.mutation(api.crew.join, args);
    await t.mutation(api.crew.join, args);
    expect((await t.query(api.talks.board, pick(talk)))!.crew).toHaveLength(1);
  });
});

describe("practice crew", () => {
  it("plays five people through the real sign-off, labelled as practice", async () => {
    const t = setup();
    const talk = await openTalk(t);
    await t.mutation(api.practice.start, pick(talk));
    await t.mutation(api.practice.start, pick(talk));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const { crew } = (await t.query(api.talks.board, pick(talk)))!;
    expect(crew.map((m) => [m.name, m.language, m.status])).toEqual([
      ["Luis", "es", "signed"], ["Thiago", "pt", "signed"], ["Minh", "vi", "signed"],
      ["Wei", "zh", "signed"], ["Dana", "en", "needs_person"],
    ]);
    expect(crew.every((m) => m.practice)).toBe(true);
    const record = await t.query(api.talks.record, pick(talk));
    expect(record!.crew[0].answers.map((a) => a.passed)).toEqual([true, false, true]);
  });

  it("works on the ladder talk too", async () => {
    const t = setup();
    const talk = await openTalk(t, "ladder");
    await t.mutation(api.practice.start, pick(talk));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const { crew } = (await t.query(api.talks.board, pick(talk)))!;
    expect(crew.filter((m) => m.status === "signed")).toHaveLength(4);
  });
});

describe("keeping data only as long as needed", () => {
  it("deletes a talk and everything in it after two days", async () => {
    const t = setup();
    const talk = await openTalk(t);
    const token = await joinTalk(t, talk.code);
    await t.mutation(api.crew.answer, { token, questionId: "how-far", transcript: "dos pies", by: "voice" });
    expect(await t.mutation(internal.talks.expire, {})).toBe(0);
    vi.advanceTimersByTime(49 * 60 * 60 * 1000);
    expect(await t.mutation(internal.talks.expire, {})).toBe(1);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const left = await t.run(async (ctx) => {
      const tables = ["talks", "briefings", "crew", "live", "answers", "renders"] as const;
      return Promise.all(tables.map(async (table) => (await ctx.db.query(table).take(5)).length));
    });
    expect(left).toEqual([0, 0, 0, 0, 0, 0]);
    expect(await t.query(api.crew.me, { token })).toBeNull();
  });

  it("lets the supervisor delete it now, and nobody else", async () => {
    const t = setup();
    const talk = await openTalk(t);
    await expect(t.mutation(api.talks.remove, { talkId: talk.talkId, key: newKey() })).rejects.toThrow("gone");
    await t.mutation(api.talks.remove, pick(talk));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await t.query(api.talks.board, pick(talk))).toBeNull();
  });
});

const pick = ({ talkId, key }: { talkId: string; key: string }) => ({ talkId, key });
