/** A picture or recording Hedra already has. */
export type MediaRef = { source: "url"; url: string } | { source: "asset"; asset_id: string };

export type Ask = {
  /** Which part of the job this is, so the simulation can answer it too. */
  task: { kind: "write" } | { kind: "translate"; language: string } | { kind: "back"; language: string };
  model: string;
  system: string;
  user: string;
  /** A `data:` address. */
  photo?: string;
  schema: object;
  /** An earlier answer and what was wrong with it. */
  repair?: { answer: unknown; problems: string };
};

export type Finished = { ref: MediaRef; url: string | null };

/**
 * Everything a talk needs from Hedra. The real client runs on the visitor's own key; the simulation
 * offers the same steps without calling anyone. The rest of the app can't tell them apart, which is
 * why every screen of a simulated run says so.
 */
export interface Engine {
  source: "hedra" | "simulated";
  ask<T>(request: Ask): Promise<T>;
  /** Hands over a file. The address works for an hour. */
  upload(file: Blob, name: string): Promise<MediaRef>;
  /** Starts a job and returns its id. `once` makes a repeated call harmless. */
  submit(job: { model: string; input: Record<string, unknown>; webhook: string; once: string }): Promise<string>;
  finished(jobId: string): Promise<Finished>;
}

/** A problem worth showing to the supervisor as it is. */
export class HedraProblem extends Error {}
