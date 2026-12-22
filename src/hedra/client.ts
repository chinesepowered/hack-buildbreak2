import { HedraClient, HedraError } from "@hedra/sdk";
import { HedraProblem, type Ask, type Engine, type Finished, type MediaRef } from "./engine";
import { EFFORT } from "./models";

const API = "https://api.hedra.com/v3";
const TOKEN_SECONDS = 60 * 60;
/** Enough to write, film and check the balance. Not enough to manage keys or webhooks. */
const SCOPES = ["jobs:read", "jobs:write", "models:read", "files:write", "usage:read", "chat:write"] as const;

export type Connected = { engine: Engine; balance: number | null };

/**
 * Swaps the visitor's key for a one-hour token with fewer rights, then lets go of the key. Both stay
 * in this tab's memory: our server never sees them and nothing is written to disk.
 */
export async function connect(key: string): Promise<Connected> {
  const { token } = await friendly(new HedraClient({ apiKey: key.trim() }).tokens.create({
    ttl_seconds: TOKEN_SECONDS,
    scopes: [...SCOPES],
  }));
  const hedra = new HedraClient({ apiKey: token });
  const balance = await hedra.billing.getBalance().then(
    (wallet) => (wallet.currency.toUpperCase() === "USD" ? wallet.balance : null),
    () => null,
  );
  return { engine: engineFor(hedra, token), balance };
}

function engineFor(hedra: HedraClient, token: string): Engine {
  return {
    source: "hedra",

    // The SDK covers jobs. Chat speaks OpenAI's format, so a plain request is enough.
    async ask<T>({ model, system, user, photo, schema, repair }: Ask) {
      const messages: object[] = [
        { role: "system", content: system },
        {
          role: "user",
          content: photo
            ? [{ type: "text", text: user }, { type: "image_url", image_url: { url: photo } }]
            : user,
        },
      ];
      if (repair) {
        messages.push({ role: "assistant", content: JSON.stringify(repair.answer) }, { role: "user", content: repair.problems });
      }
      const response = await fetch(`${API}/chat/completions`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages,
          response_format: { type: "json_schema", json_schema: { name: "talk", strict: true, schema } },
          max_tokens: 12_000, // Reasoning counts too, and the default of 4,096 can run out mid-answer.
          reasoning_effort: EFFORT[model],
        }),
      }).catch((error) => {
        throw new HedraProblem("We couldn't reach Hedra. Check your connection and try again.", { cause: error });
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw explain(response.status, body);
      const choice = body?.choices?.[0];
      if (choice?.finish_reason === "length") throw new HedraProblem("The talk came back cut off. Try again.");
      try {
        return JSON.parse(choice.message.content) as T;
      } catch (error) {
        throw new HedraProblem("Hedra's model answered with something we couldn't read. Try again.", { cause: error });
      }
    },

    async upload(file, name) {
      const { url } = await friendly(hedra.files.upload({ file: new File([file], name, { type: file.type }) }));
      return { source: "url", url };
    },

    async submit({ model, input, webhook, once }) {
      // Hedra can't reach a laptop, so webhooks are only for a deployed site.
      const reachable = webhook.startsWith("https://");
      const job = await friendly(hedra.jobs.submit(
        model,
        { input, ...(reachable && { webhook }) },
        { idempotencyKey: once },
      ));
      return job.job_id;
    },

    async finished(jobId): Promise<Finished> {
      for (let wait = 1200; ; wait = Math.min(wait * 1.25, 5000)) {
        await new Promise((resolve) => setTimeout(resolve, wait));
        const { status } = await friendly(hedra.jobs.getStatus(jobId, undefined, { maxRetries: 5 }));
        if (status !== "COMPLETED" && status !== "FAILED") continue;
        const job = await friendly(hedra.jobs.get(jobId));
        const output = job.outputs?.[0];
        const error = job.error?.message ?? output?.error?.message;
        if (status === "FAILED" || error || !output) throw new HedraProblem(error ?? "Hedra couldn't finish this one.");
        const ref: MediaRef | null = output.asset_id
          ? { source: "asset", asset_id: output.asset_id }
          : output.url ? { source: "url", url: output.url } : null;
        if (!ref) throw new HedraProblem("Hedra finished, but sent no file.");
        return { ref, url: output.url ?? null };
      }
    },
  };
}

async function friendly<T>(request: PromiseLike<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof HedraError) throw explain(error.statusCode, error.body, error);
    throw error;
  }
}

function explain(status: number | undefined, body: unknown, cause?: unknown): HedraProblem {
  const said = (body as { error?: { message?: string } } | null)?.error?.message;
  const message =
    status === 401 ? "Hedra didn't accept that key. Copy it again from your API keys page."
    : status === 402 ? "Your Hedra wallet doesn't have enough for this. Add funds, then try again."
    : status === 403 ? `This Hedra key isn't allowed to do that.${said ? ` Hedra says: ${said}` : ""}`
    : status === 429 ? "Hedra is getting too many requests from this account. Wait a minute and try again."
    : status === undefined ? "We couldn't reach Hedra. Check your connection and try again."
    : `Hedra returned an error (${status}).${said ? ` ${said}` : ""}`;
  return new HedraProblem(message, { cause });
}
