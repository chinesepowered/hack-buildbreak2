import history from "../../shared/ruleHistory.json";
import { formatDate } from "../lib/format";

const REPO = "https://github.com/chinesepowered/hack-buildbreak2";

/** Where every version came from. `pnpm rule:history` rebuilds each one from git and scores it. */
export function RuleHistory() {
  const { answers, versions } = history;
  return (
    <section className="rule-history" id="history">
      <h2>Every version, and why it changed</h2>
      <p>
        This code clears people for dangerous work, and an AI agent wrote it. So each version keeps the change that made it, what
        the agent was asked to do, and its score on every answer we've collected since, {answers.wrong} wrong ones and{" "}
        {answers.right} right ones in five languages. A signed record names the version that judged it.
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
              {unseen && (
                <p className="version-unseen">
                  On {unseen.wrong + unseen.right} answers it had never seen, it signed off{" "}
                  <b>{unseen.wrongSignedOff} of {unseen.wrong}</b> wrong ones and refused <b>{unseen.rightRefused} of {unseen.right}</b> right ones.
                </p>
              )}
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
            <dl>
              <div data-bad={wrongSignedOff > 0}><dt>wrong answers signed off</dt><dd>{wrongSignedOff}<span> of {answers.wrong}</span></dd></div>
              <div data-bad={rightRefused > 0}><dt>right answers refused</dt><dd>{rightRefused}<span> of {answers.right}</span></dd></div>
            </dl>
          </li>
        ))}
      </ol>
      <p className="rule-check">
        Check it yourself: <code>pnpm rule:history</code> rebuilds every version from git and scores it again.
      </p>
    </section>
  );
}
