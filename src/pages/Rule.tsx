import { checkAnswer } from "../../shared/answerCheck";
import { RULE } from "../../shared/rule";
import { Yuzu } from "../art/Yuzu";
import { Brand, Marked } from "../components/bits";
import { askedIn, RuleTester } from "../components/RuleTester";
import { RuleHistory } from "../components/RuleHistory";
import { wrongWords } from "../lib/reasons";
import { Link } from "../lib/route";

type Example = { ask: "see-crack" | "how-far"; said: string };
const crack = (said: string): Example => ({ ask: "see-crack", said });
const back = (said: string): Example => ({ ask: "how-far", said });

/** The six parts of the rule. The code comment in shared/answerCheck.ts says the same thing. */
const PARTS: { name: string; text: string; examples: Example[] }[] = [
  {
    name: "Every fact has to be said",
    text: "A question lists its facts, and each fact lists the phrases that count. The answer needs one phrase for each fact.",
    examples: [crack("I get out, then I tell my supervisor."), crack("I tell my supervisor.")],
  },
  {
    name: "No doesn't count, and neither does maybe",
    text: "The right words with a no mean the opposite. With an if, an or, or a might, they aren't a promise yet.",
    examples: [
      crack("I don't have to get out, I call the foreman."), crack("I get out or I call the foreman."),
      crack("I get out, and if my boss is around I tell him."), crack("I don't wait, I get out and call the foreman."),
    ],
  },
  {
    name: "A limit only works one way",
    text: "Amounts are compared as numbers, in whatever unit people use. Where the talk says “at least”, less is wrong, and so is saying that less will do.",
    examples: [back("Less than two feet."), back("They say two feet, but one's plenty."), back("Never less than twenty-four inches.")],
  },
  {
    name: "Order counts when it's dangerous to swap",
    text: "Telling someone before you climb out leaves you standing in the trench. Where the talk says order matters, the facts have to come in that order, with nothing else before them.",
    examples: [
      crack("I tell my supervisor, then I get out."), crack("I lay this pipe, then I get out and tell my supervisor."),
      crack("I don't call my supervisor until I'm out."),
    ],
  },
  {
    name: "A correction replaces what came before",
    text: "People change their minds mid-sentence. Their last word is the one that counts.",
    examples: [back("Two feet. No, one foot."), back("One foot. No, sorry, two feet.")],
  },
  {
    name: "Some words rule an answer out",
    text: "A question can list things nobody should do, and an answer with one of them never signs off.",
    examples: [crack("I finish digging, then I get out and tell my boss.")],
  },
];

export function Rule() {
  return (
    <div className="home rule-page">
      <header className="home-bar">
        <Brand />
        <nav>
          <a href="#history">Every version</a>
          <Link href="/">Try a talk</Link>
        </nav>
      </header>

      <section className="rule-top">
        <div>
          <h1>The rule that signs people off</h1>
          <p>
            A worker's own words clear them to start work, so what counts as a right answer is written down here.
            It is ordinary code, the same on this page as on the server. No AI model decides, and the same answer always gets the same result.
          </p>
          <p className="rule-version"><b>Version {RULE.version.slice(1)}</b> judges answers now. <a href="#history">See what changed and why</a></p>
        </div>
        <Yuzu className="rule-yuzu" />
      </section>

      <section className="rule-parts">
        <ol>
          {PARTS.map(({ name, text, examples }) => (
            <li key={name}>
              <div>
                <h2>{name}</h2>
                <p>{text}</p>
              </div>
              <ul>{examples.map((example) => <Said key={example.said} {...example} />)}</ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="rule-try">
        <div>
          <h2>Try to fool it</h2>
          <p>
            Type anything, in any of these languages. If you find a wrong answer that signs off, it belongs in the list of
            answers every new version is tested on.
          </p>
          <p>
            It has limits, and we'd rather you knew them. It checks what someone says, not whether they'll do it. It also can't tell a
            guess from knowledge, so every answer stays on the record word for word for the supervisor to read.
          </p>
        </div>
        <RuleTester />
      </section>

      <RuleHistory />
    </div>
  );
}

/** An answer judged right here, by the code the server runs. */
function Said({ ask, said }: Example) {
  const result = checkAnswer(said, askedIn(ask, "en"), "en");
  return (
    <li data-passed={result.passed}>
      <span>“<Marked text={said} spans={result.hits.flatMap((hit) => hit.spans)} wrong={wrongWords(result)} />”</span>
      <b>{result.passed ? "Signs off" : "Doesn't sign off"}</b>
    </li>
  );
}
