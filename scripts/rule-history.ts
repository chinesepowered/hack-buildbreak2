/**
 * Where every version of the sign-off rule came from, and how good it is.
 *
 *   pnpm rule:history           check shared/ruleHistory.json and print it
 *   pnpm rule:history --write   fill it in, after adding a new version's commit, title and reason
 *
 * Each version is rebuilt from its own git commit, checked against the hash that commit declares,
 * and scored twice: on today's list of right and wrong answers, and on a reviewer's list that its
 * commit doesn't have yet. The goal behind a change, and the brief any reviewer got, are read from
 * the Entire checkpoint that belongs to the commit.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CASES, type Case } from "../shared/cases";
import { isSampleLang } from "../shared/languages";

const FILE = "shared/ruleHistory.json";
type Version = {
  version: string;
  commit: string;
  title: string;
  why: string;
  date?: string;
  sha256?: string;
  wrongSignedOff?: number;
  rightRefused?: number;
  /** Who wrote the answers it was first tried on, and how that went. */
  unseen?: { by: Case["by"]; wrong: number; right: number; wrongSignedOff: number; rightRefused: number } | null;
  entire?: { checkpoint: string; goal: string | null; reviews: { task: string; brief: string }[] } | null;
};
type History = { answers: { wrong: number; right: number }; versions: Version[] };

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });

// The built-in talks keep their phrases in git next to the rule, so an old version is judged with its own.
const cases = CASES.filter((item) => isSampleLang(item.lang));
const wrong = cases.filter((item) => item.expect === "refuse");
const right = cases.filter((item) => item.expect === "pass");

async function rebuild(commit: string, unseenBy?: Case["by"]) {
  const folder = mkdtempSync(join(tmpdir(), "rule-"));
  try {
    execFileSync("sh", ["-c", 'git archive "$1" shared | tar -x -C "$2"', "sh", commit, folder]);
    const { RULE } = await import(join(folder, "shared/rule.ts"));
    const { checkAnswer } = await import(join(folder, "shared/answerCheck.ts"));
    const { sampleScript } = await import(join(folder, "shared/samples/index.ts"));
    const hash = createHash("sha256");
    for (const file of RULE.files ?? ["shared/answerCheck.ts"]) hash.update(readFileSync(join(folder, file)));
    const passes = ({ lang, talk, question, said }: (typeof cases)[number]) => {
      const asked = sampleScript(talk, lang).questions.find((item: { id: string }) => item.id === question);
      return checkAnswer(said, RULE.version === "v1" ? asked.points : asked, lang).passed;
    };
    let unseen: Version["unseen"] = null;
    if (unseenBy) {
      const list = CASES.filter((item) => item.by === unseenBy);
      const old = await import(join(folder, "shared/cases/index.ts"));
      const known = new Set((old.CASES as Case[]).filter((item) => item.by === unseenBy).map((item) => item.said));
      if (list.some((item) => known.has(item.said))) throw new Error(`${commit} already has answers by ${unseenBy}`);
      const signsOff = (item: Case) => checkAnswer(item.said, old.questionOf(item), item.lang).passed;
      const count = (expect: Case["expect"], passed: boolean) => list.filter((item) => item.expect === expect && signsOff(item) === passed).length;
      unseen = {
        by: unseenBy,
        wrong: list.filter((item) => item.expect === "refuse").length, right: list.filter((item) => item.expect === "pass").length,
        wrongSignedOff: count("refuse", true), rightRefused: count("pass", false),
      };
    }
    return {
      unseen,
      version: RULE.version as string,
      declared: RULE.sha256 as string,
      sha256: hash.digest("hex"),
      wrongSignedOff: wrong.filter(passes),
      rightRefused: right.filter((item) => !passes(item)),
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
    const known = new Set(older.flatMap((version) => version.entire?.reviews.map((review) => review.task) ?? []));
    return {
      checkpoint,
      goal: goal ?? null,
      reviews: (tasks as { tool_use_id: string; task_description: string }[]).filter((task) => !known.has(task.task_description)).map((task) => {
        const [first] = run("entire", "checkpoint", "explain", checkpoint, "--transcript", "--task", task.tool_use_id).split("\n");
        const brief: string = JSON.parse(first).message.content;
        return { task: task.task_description, brief: brief.split("\n\n")[0] };
      }),
    };
  } catch {
    return undefined;
  }
}

const history: History = JSON.parse(readFileSync(FILE, "utf8"));
const problems: string[] = [];
const versions: Version[] = [];
for (const known of history.versions.toReversed()) {
  const found = await rebuild(known.commit, known.unseen?.by);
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
  console.log(`  score       signs off ${found.wrongSignedOff.length} of ${wrong.length} wrong answers, refuses ${found.rightRefused.length} of ${right.length} right ones`);
  if (found.unseen) console.log(`  unseen      signed off ${found.unseen.wrongSignedOff} of ${found.unseen.wrong} wrong answers it had never seen, refused ${found.unseen.rightRefused} of ${found.unseen.right} right ones`);
  console.log(`  Entire      ${checkpoint || "none: written before Entire was switched on"}`);
  const { goal, reviews = [] } = versions.at(-1)!.entire ?? {};
  if (goal) console.log(`  goal        ${goal}`);
  for (const { task, brief } of reviews) console.log(`  reviewer    ${task}: ${brief}`);
  if (process.argv.includes("--list")) for (const item of found.wrongSignedOff) console.log(`    signs off ${item.lang} “${item.said}”`);
}

const now: History = { answers: { wrong: wrong.length, right: right.length }, versions: versions.toReversed() };
if (process.argv.includes("--write")) {
  writeFileSync(FILE, JSON.stringify(now, null, 2) + "\n");
  console.log(`\nWrote ${FILE}`);
} else if (JSON.stringify(now) !== JSON.stringify(history)) {
  problems.push(`${FILE} is out of date. Run pnpm rule:history --write`);
}
for (const problem of problems) console.error(`\n✗ ${problem}`);
if (problems.length) process.exit(1);
console.log("\nEvery version matches its commit.");
