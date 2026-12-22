import { useState, type FormEvent } from "react";
import { Notice } from "../components/bits";
import type { Connected } from "../hedra/client";

type Props = { onKey: (connected: Connected) => void; onSimulate: () => void };

/** The first choice: your own Hedra account, or a rehearsal that never leaves the page. */
export function Start({ onKey, onSimulate }: Props) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const { connect } = await import("../hedra/client");
      const connected = await connect(key);
      setKey(""); // From here on only the one-hour token is used.
      onKey(connected);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "That didn't work. Try again.");
      setBusy(false);
    }
  };

  return (
    <div className="start">
      <header>
        <h1>Make your own talk</h1>
        <p>A photo and a few words go in. A talk in every language on your crew comes out, and you approve each word before anyone sees it.</p>
      </header>
      <form className="card" onSubmit={submit}>
        <h2>Use your Hedra key</h2>
        <p>
          Hedra writes, translates, voices and films the talk on your own account. This page swaps your key for a
          one-hour token and forgets the key. Our server never gets either of them.
        </p>
        <label htmlFor="hedra-key">Hedra API key</label>
        <input id="hedra-key" type="password" autoComplete="off" spellCheck={false} value={key} onChange={(event) => setKey(event.target.value)} />
        {error && <Notice tone="bad">{error}</Notice>}
        <div className="start-actions">
          <button className="button" disabled={busy || key.trim().length < 12}>{busy ? "Connecting…" : "Connect"}</button>
          <a href="https://www.hedra.com/develop/api-keys" target="_blank" rel="noreferrer">Get a key</a>
        </div>
      </form>
      <section className="card card-tape">
        <h2>Watch a simulated run</h2>
        <p>
          No key needed. You get the same screens and steps with a trench talk we prepared. Nothing is sent to
          Hedra, and your own photo and words aren't used.
        </p>
        <div className="start-actions">
          <button className="button button-plain" onClick={onSimulate}>Start the simulation</button>
        </div>
      </section>
    </div>
  );
}
