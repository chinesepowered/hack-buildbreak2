/**
 * Where every version of the sign-off rule came from, and how good it is.
 *
 *   pnpm rule:history           check shared/ruleHistory.json and print it
 *   pnpm rule:history --write   fill it in, after adding a new version's commit, title and reason
 *
 * Each version is rebuilt from its own git commit, checked against the hash that commit declares,
 * and scored twice: on every answer we've collected, and on the newest reviewer's answers alone, if
 * its commit doesn't have them yet. The goal behind a change, and the brief any reviewer got, are
 * read from the Entire checkpoint that belongs to the commit.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CASES, type Case } from "../shared/cases";
import { isSampleLang } from "../shared/languages";

const FILE = "shared/ruleHistory.json";
/** Wrote what a crew would say, right and wrong, without ever seeing the rule. */
const NEWEST_REVIEWER: Case["by"] = "crew2";
type Version = {
  version: string;
  commit: string;
  title: string;
  why: string;
  date?: string;
  sha256?: string;
  wrongSignedOff?: number;
  rightRefused?: number;
  /** How it did on the newest reviewer's answers, unless it was written after them. */
  unseen?: { wrongSignedOff: number; rightRefused: number } | null;
  entire?: { checkpoint: string; goal: string | null; reviews: { task: string; brief: string }[] } | null;
};
type Count = { wrong: number; right: number };
type History = { answers: Count; newest: Count; versions: Version[] };

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });

// The built-in talks keep their phrases in git next to the rule, so an old version is judged with its own.
const cases = CASES.filter((item) => isSampleLang(item.lang));
const newest = cases.filter((item) => item.by === NEWEST_REVIEWER);
const wrong = (list: Case[]) => list.filter((item) => item.expect === "refuse");
const right = (list: Case[]) => list.filter((item) => item.expect === "pass");
const name = ({ lang, question, said }: Case) => `${lang} ${question} ${said}`;
const count = (list: Case[]): Count => ({ wrong: wrong(list).length, right: right(list).length });

async function rebuild(commit: string) {
  const folder = mkdtempSync(join(tmpdir(), "rule-"));
  try {
    execFileSync("sh", ["-c", 'git archive "$1" shared | tar -x -C "$2"', "sh", commit, folder]);
    const { RULE } = await import(join(folder, "shared/rule.ts"));
    const { checkAnswer } = await import(join(folder, "shared/answerCheck.ts"));
    const { sampleScript } = await import(join(folder, "shared/samples/index.ts"));
    const hash = createHash("sha256");
    for (const file of RULE.files ?? ["shared/answerCheck.ts"]) hash.update(readFileSync(join(folder, file)));
    const passes = ({ lang, talk, question, said }: Case) => {
      const asked = sampleScript(talk, lang).questions.find((item: { id: string }) => item.id === question);
      return checkAnswer(said, RULE.version === "v1" ? asked.points : asked, lang).passed;
    };
    const list = join(folder, "shared/cases/cases.json");
    const known = new Set((existsSync(list) ? (JSON.parse(readFileSync(list, "utf8")) as Case[]) : []).map(name));
    const score = (answers: Case[]) => ({ wrongSignedOff: wrong(answers).filter(passes), rightRefused: right(answers).filter((item) => !passes(item)) });
    const fair = newest.some((item) => known.has(name(item))) ? null : score(newest);
    return {
      version: RULE.version as string,
      declared: RULE.sha256 as string,
      sha256: hash.digest("hex"),
      ...score(cases),
      unseen: fair && { wrongSignedOff: fair.wrongSignedOff.length, rightRefused: fair.rightRefused.length },
    };
  } finally {
    rmSync(folder, { recursive: true });
  }
}

/** What Entire kept: undefined when this clone doesn't have the checkpoint. */
function recorded(checkpoint: string, older: Version[]): NonNullable<Version["entire"]> | undefined {
  try {
    const { tasks = [] } = JSON.parse(run("entire", "checkpoint", "explain", checkpoint, "--json"));
    const goals = [...run("entire", "checkpoint", "explain", checkpoint, "--transcript").matchAll(/"command":"echo \\"Entire-Session-Intent: (.*?)\\""/g)];
    // A session's transcript grows, so a later checkpoint still has the goals and reviews of the ones before it.
    const goal = goals.map(([, text]) => text).findLast((text) => /sign-off rule/i.test(text) && !older.some((version) => version.entire?.goal === text));
    const reviews = (tasks as { tool_use_id: string; task_description: string }[]).map((task) => {
      const [first] = run("entire", "checkpoint", "explain", checkpoint, "--transcript", "--task", task.tool_use_id).split("\n");
      const brief: string = JSON.parse(first).message.content;
      return { task: task.task_description, brief: brief.split("\n\n")[0] };
    });
    // Two reviewers with the same brief are listed once.
    const known = new Set(older.flatMap((version) => version.entire?.reviews.map((review) => review.brief) ?? []));
    return {
      checkpoint,
      goal: goal ?? null,
      reviews: reviews.filter(({ brief }, i) => !known.has(brief) && reviews.findIndex((other) => other.brief === brief) === i),
    };
  } catch {
    return undefined;
  }
}

const history: History = JSON.parse(readFileSync(FILE, "utf8"));
const problems: string[] = [];
const versions: Version[] = [];
for (const known of history.versions.toReversed()) {
  const found = await rebuild(known.commit);
  const checkpoint = run("git", "log", "-1", "--format=%(trailers:key=Entire-Checkpoint,valueonly)", known.commit).trim();
  const session = checkpoint ? recorded(checkpoint, versions) : null;
  if (found.version !== known.version) problems.push(`${known.commit} holds ${found.version}, not ${known.version}`);
  if (found.sha256 !== found.declared) problems.push(`${known.version}: the rule doesn't match the hash its commit declares`);
  if (session === undefined) console.log(`(${known.version}: its Entire session isn't in this clone, so the recorded goal is kept as it is)`);

  versions.push({
    version: known.version,
    date: run("git", "log", "-1", "--format=%aI", known.commit).trim(),
    commit: known.commit,
    sha256: found.sha256,
    title: known.title,
    why: known.why,
    wrongSignedOff: found.wrongSignedOff.length,
    rightRefused: found.rightRefused.length,
    unseen: found.unseen,
    entire: session === undefined ? known.entire : session,
  });

  console.log(`\n${known.version}  ${known.title}`);
  console.log(`  commit      ${known.commit.slice(0, 7)}, ${versions.at(-1)!.date}`);
  const all = count(cases);
  console.log(`  all answers signs off ${found.wrongSignedOff.length} of ${all.wrong} wrong ones, refuses ${found.rightRefused.length} of ${all.right} right ones`);
  const fair = count(newest);
  console.log(`  new answers ${found.unseen ? `signs off ${found.unseen.wrongSignedOff} of ${fair.wrong} wrong ones, refuses ${found.unseen.rightRefused} of ${fair.right} right ones` : "none left that it hasn't seen"}`);
  console.log(`  Entire      ${checkpoint || "none: written before Entire was switched on"}`);
  const { goal, reviews = [] } = versions.at(-1)!.entire ?? {};
  if (goal) console.log(`  goal        ${goal}`);
  for (const { task, brief } of reviews) console.log(`  reviewer    ${task}: ${brief}`);
  if (process.argv.includes("--list")) for (const item of found.wrongSignedOff) console.log(`    signs off ${item.lang} “${item.said}”`);
}

const now: History = { answers: count(cases), newest: count(newest), versions: versions.toReversed() };
if (process.argv.includes("--write")) {
  writeFileSync(FILE, JSON.stringify(now, null, 2) + "\n");
  console.log(`\nWrote ${FILE}`);
} else if (JSON.stringify(now) !== JSON.stringify(history)) {
  problems.push(`${FILE} is out of date. Run pnpm rule:history --write`);
}
for (const problem of problems) console.error(`\n✗ ${problem}`);
if (problems.length) process.exit(1);
console.log("\nEvery version matches its commit.");
