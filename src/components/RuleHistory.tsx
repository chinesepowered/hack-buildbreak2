import history from "../../shared/ruleHistory.json";
import { formatDate } from "../lib/format";

const REPO = "https://github.com/chinesepowered/hack-buildbreak2";

/** Where every version came from. `pnpm rule:history` rebuilds each one from git and scores it. */
export function RuleHistory() {
  const { answers, newest, versions } = history;
  return (
    <section className="rule-history" id="history">
      <h2>Every version, and why it changed</h2>
      <p>
        This code clears people for dangerous work, and an AI agent wrote it. So each version keeps the commit that made it and what
        Entire recorded while the agent worked. A signed record names the version that judged it.
      </p>
      <p>
        The big numbers are a fair test. A reviewer who never saw the rule wrote {newest.wrong} wrong answers and {newest.right} right
        ones, the way a crew would say them in five languages, and versions 1 to 4 were committed before that list was opened. A right
        answer that's refused costs a minute: Yuzu plays that part again and asks once more.
      </p>
      <ol>
        {versions.map(({ version, title, why, date, commit, wrongSignedOff, rightRefused, unseen, entire }) => (
          <li key={version}>
            <div className="version-name">
              <b>{version}</b>
              <time dateTime={date}>{formatDate(Date.parse(date))}</time>
            </div>
            <div>
              <h3>{title}</h3>
              <p>{why}</p>
              <p>
                On all {(answers.wrong + answers.right).toLocaleString("en-US")} answers we've collected, it signs off {wrongSignedOff}{" "}
                wrong {wrongSignedOff === 1 ? "one" : "ones"} and refuses {rightRefused} right {rightRefused === 1 ? "one" : "ones"}.
              </p>
              {entire?.goal && (
                <figure>
                  <blockquote>{entire.goal}.</blockquote>
                  <figcaption>The goal the agent stated, recorded by Entire</figcaption>
                </figure>
              )}
              {entire?.reviews.map((review) => (
                <figure key={review.task}>
                  <blockquote>{review.brief}</blockquote>
                  <figcaption>What its reviewer was told, recorded by Entire</figcaption>
                </figure>
              ))}
              <p className="version-trail">
                <a href={`${REPO}/commit/${commit}`}>Commit {commit.slice(0, 7)}</a>
                {entire && <span>Entire checkpoint <code>{entire.checkpoint}</code></span>}
              </p>
            </div>
            {unseen ? (
              <dl>
                <div data-bad={unseen.wrongSignedOff > 0}><dt>wrong answers signed off</dt><dd>{unseen.wrongSignedOff}<span> of {newest.wrong}</span></dd></div>
                <div><dt>right answers refused</dt><dd>{unseen.rightRefused}<span> of {newest.right}</span></dd></div>
              </dl>
            ) : (
              <p className="version-untested">Not tested on new answers yet</p>
            )}
          </li>
        ))}
      </ol>
      <p className="rule-check">
        Check it yourself: <code>pnpm rule:history</code> rebuilds every version from git and scores it again.
      </p>
    </section>
  );
}
