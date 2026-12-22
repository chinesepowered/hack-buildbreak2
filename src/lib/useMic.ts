import { useCallback, useEffect, useRef, useState } from "react";

export type Pass = { token: string; model: string; languages: string[]; keyterms: string[]; seconds: number };
export type MicState = "off" | "opening" | "listening" | "finishing";

type Options = {
  /** Asks our server for a one-minute AssemblyAI pass. */
  getPass: () => Promise<Pass>;
  /** The words so far, several times a second. */
  onWords: (text: string) => void;
  /** The finished text. Empty if nothing was said. */
  onDone: (text: string) => void;
  onProblem: (kind: "blocked" | "failed", error: unknown) => void;
  /** Send once they stop talking. A supervisor describing a site gets to pause instead. */
  sendOnSilence: boolean;
  /** "near-field" for a phone in the hand, "far-field" for someone standing back from it. */
  focus?: "near-field" | "far-field";
};

/** Silence after a finished sentence before we take the answer as complete. */
const PATIENCE_MS = 1500;
const NOTHING_SAID_MS = 12_000;
/** The longest anyone waits for a connection, including a turn in the queue when a whole crew answers. */
const CONNECT_MS = 65_000;

/**
 * Streams the microphone straight from the browser to AssemblyAI. Recording starts before the
 * connection is up and the first moments are sent once it is, so nobody's first word gets lost.
 */
export function useMic(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const [state, setState] = useState<MicState>("off");
  /** True while others are ahead of us. The recording is already running, so they can speak. */
  const [queued, setQueued] = useState(false);
  const session = useRef<{ finish: () => void; abort: () => void } | null>(null);
  /** Put this ref on an element to give it a --level from 0 to 1 while someone speaks. */
  const meter = useRef<HTMLElement | null>(null);

  const start = useCallback(async () => {
    if (session.current) return;
    setState("opening");

    let stream: MediaStream | undefined;
    let audio: AudioContext | undefined;
    let transcriber: import("assemblyai/streaming").StreamingTranscriber | undefined;
    let over = false;
    let connected = false;
    let finishing = false;
    const waiting: ArrayBuffer[] = [];
    const turns = new Map<number, string>();
    const text = () => [...turns.entries()].sort(([a], [b]) => a - b).map(([, words]) => words).filter(Boolean).join(" ").trim();
    let silence: ReturnType<typeof setTimeout> | undefined;
    let behind = 0; // Milliseconds of recording the service still has to work through.
    const slow = setTimeout(() => setQueued(true), 3500);

    const release = () => {
      clearTimeout(silence);
      clearTimeout(slow);
      setQueued(false);
      stream?.getTracks().forEach((track) => track.stop());
      void audio?.close().catch(() => {});
      // Speech recognition is billed while the socket is open, so always end the session.
      void transcriber?.close(false).catch(() => {});
      meter.current?.style.setProperty("--level", "0");
      session.current = null;
      setState("off");
    };
    const end = (report: () => void) => {
      if (over) return;
      over = true;
      release();
      report();
    };
    const done = () => end(() => latest.current.onDone(text()));
    session.current = {
      finish: () => {
        if (over || finishing) return;
        finishing = true;
        setState("finishing");
        clearTimeout(silence);
        stream?.getTracks().forEach((track) => track.stop());
        if (connected) askForLastWords();
        else silence = setTimeout(done, CONNECT_MS); // What they said is recorded and waiting to be sent.
      },
      abort: () => end(() => {}),
    };
    // Ending the session makes AssemblyAI finish every word it has, even if it is still catching up.
    const askForLastWords = () => {
      const patience = 3000 + behind;
      silence = setTimeout(done, patience);
      void transcriber?.close(true, patience).catch(() => {}).then(done);
    };

    try {
      const pass = latest.current.getPass();
      pass.catch(() => {});
      try {
        // Raw audio on purpose. AssemblyAI's Voice Focus already deals with the noise, and with the
        // browser's own noise suppression on top, a noisy test answer lost its last four words.
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
      } catch (error) {
        return end(() => latest.current.onProblem("blocked", error));
      }
      if (over) return stream.getTracks().forEach((track) => track.stop());

      audio = new AudioContext();
      await audio.audioWorklet.addModule("/pcm-worklet.js");
      if (over) return;
      const tap = new AudioWorkletNode(audio, "pcm-16k");
      audio.createMediaStreamSource(stream).connect(tap);
      tap.port.onmessage = ({ data }: MessageEvent<{ pcm: ArrayBuffer; level: number }>) => {
        meter.current?.style.setProperty("--level", data.level.toFixed(3));
        if (over) return;
        if (connected) transcriber!.sendAudio(data.pcm);
        else waiting.push(data.pcm);
      };
      setState((current) => (current === "opening" ? "listening" : current));

      const [{ StreamingTranscriber }, { token, model, languages, keyterms, seconds }] = await Promise.all([
        import("assemblyai/streaming"),
        pass,
      ]);
      if (over) return;
      transcriber = new StreamingTranscriber({
        token,
        speechModel: model as never,
        sampleRate: 16_000,
        languageCodes: languages,
        keytermsPrompt: keyterms.length ? keyterms : undefined,
        voiceFocus: latest.current.focus ?? "near-field",
        minTurnSilence: 400,
        maxTurnSilence: 1000,
        connectTimeout: 8000, // The default of one second is too short for a phone with one bar.
        maxConnectionRetries: 1,
      });
      transcriber.on("turn", (turn) => {
        if (over) return;
        turns.set(turn.turn_order, turn.transcript);
        const words = text();
        latest.current.onWords(words);
        clearTimeout(silence);
        if (!turn.end_of_turn) return;
        if (finishing) return; // There may be more. The end of the session is the signal.
        if (latest.current.sendOnSilence && words) silence = setTimeout(done, PATIENCE_MS);
      });
      const lost = (error: unknown) => (finishing || text() ? done() : end(() => latest.current.onProblem("failed", error)));
      transcriber.on("error", lost);
      transcriber.on("close", (code) => lost(new Error(`Speech connection closed (${code})`)));
      await transcriber.connect();
      if (over) return;
      connected = true;
      clearTimeout(slow);
      setQueued(false);
      behind = waiting.length * 50;
      for (const pcm of waiting.splice(0)) transcriber.sendAudio(pcm);
      clearTimeout(silence);
      if (finishing) askForLastWords();
      else if (latest.current.sendOnSilence) silence = setTimeout(done, NOTHING_SAID_MS);
      setTimeout(() => !over && session.current?.finish(), (seconds - 4) * 1000);
    } catch (error) {
      end(() => latest.current.onProblem("failed", error));
    }
  }, []);

  const finish = useCallback(() => session.current?.finish(), []);
  useEffect(() => () => session.current?.abort(), []);
  return { state, queued, start, finish, meter };
}
