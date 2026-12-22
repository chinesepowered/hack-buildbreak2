import Ajv from "ajv";
import avatar from "./schemas/hedra-avatar.json";
import scene from "./schemas/flux-3-image-klein.json";
import translator from "./schemas/deepseek-v4.1-flash-1017-fast.json";
import voice from "./schemas/elevenlabs-v3.json";
import writer from "./schemas/glm-5.3.json";

/** Input schemas copied from Hedra's model catalog (GET /v3/models/{model}), without the prose. */
const SCHEMAS: Record<string, object> = {
  "hedra-avatar": avatar, "flux-3-image-klein": scene, "elevenlabs-v3": voice,
  "glm-5.3": writer, "deepseek-v4.1-flash-1017-fast": translator,
};
const ajv = new Ajv({ strict: false, formats: { uri: (text: string) => URL.canParse(text) } });

export type Seen = { method: string; path: string; auth: string; once: string | null; body: any };

type Options = {
  /** What the language models say. Gets the whole chat request. */
  chat: (request: any) => object;
  /** Files for finished jobs. */
  output?: (model: string) => object;
  /** Answers this path with an error instead. */
  refuse?: { path: string; status: number; message: string };
};

/**
 * Stands in for api.hedra.com in tests. It turns away any request that doesn't fit the schema Hedra
 * publishes for that model, so a passing test means the real API would accept the same request.
 */
export function fakeHedra({ chat, output, refuse }: Options) {
  const seen: Seen[] = [];
  const models = new Map<string, string>();
  const json = (body: object, status = 200) => Response.json(body, { status });
  const refusal = (status: number, message: string) => json({ error: { message } }, status);
  const problems = (model: string, input: unknown) => {
    const schema = SCHEMAS[model];
    if (!schema) return `There is no model called ${model}.`;
    return ajv.validate(schema, input) ? null : ajv.errorsText();
  };

  async function handle(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname.replace("/v3", "");
    const isJson = request.headers.get("content-type")?.includes("json");
    const body = isJson ? await request.json() : null;
    const auth = request.headers.get("authorization") ?? "";
    seen.push({ method: request.method, path, auth, once: request.headers.get("idempotency-key"), body });

    if (refuse?.path === path) return refusal(refuse.status, refuse.message);
    if (path === "/tokens") return json({ token: "short-lived", expires_at: new Date(Date.now() + 36e5).toISOString() });
    if (auth !== "Bearer short-lived" && auth !== "Key short-lived") return refusal(401, "Unknown credentials.");
    if (path === "/balance") return json({ balance: 12.5, currency: "USD" });
    if (path === "/files") return json({ url: `https://files.hedra.test/upload-${seen.length}` });
    if (path === "/chat/completions") {
      const wrong = problems(body.model, body);
      if (wrong) return refusal(422, wrong);
      return json({ choices: [{ finish_reason: "stop", message: { role: "assistant", content: JSON.stringify(chat(body)) } }] });
    }
    const model = path.match(/^\/models\/(.+)$/)?.[1];
    if (model) {
      const wrong = problems(model, body.input);
      if (wrong) return refusal(422, wrong);
      const id = `job_${seen.length}`;
      models.set(id, model);
      return json({ job_id: id, status: "QUEUED" });
    }
    const [, job, status] = path.match(/^\/jobs\/([^/]+)(\/status)?$/) ?? [];
    if (!models.has(job)) return refusal(404, "No such job.");
    if (status) return json({ job_id: job, status: "COMPLETED", progress: 1 });
    return json({
      job_id: job, status: "COMPLETED",
      outputs: [{ status: "COMPLETED", asset_id: `asset_${job}`, ...output?.(models.get(job)!) }],
    });
  }
  return { seen, handle, fetch: (url: RequestInfo | URL, init?: RequestInit) => handle(new Request(url, init)) };
}

/** What the writer might send back for a photo of a wet loading dock. */
export const WRITTEN = {
  people: false,
  noticed: ["The dock light is broken."],
  title: "The wet loading dock",
  lines: [
    { id: "hello", text: "Hi, I'm Yuzu. One minute about the loading dock." },
    { id: "ice", text: "There's ice by dock two. Walk around the cones, not between them, or you'll go down hard." },
    { id: "chock", text: "Chock the truck's wheels before anyone steps inside it. Trucks roll." },
  ],
  questions: [
    {
      id: "way", text: "You need to get past dock two. Which way do you go?", covers: "ice", inOrder: false,
      points: [{ id: "around", en: "Around the cones", limit: "none", accept: ["around", "go round", "outside the cones"] }],
      refuse: ["between the cones", "jump over"],
      right: "I go around the cones.", wrong: "Straight through the middle.",
    },
    {
      id: "wheels", text: "A truck just backed in. What do you do before you step inside?", covers: "chock", inOrder: false,
      points: [{ id: "chocks", en: "Chock the wheels", limit: "none", accept: ["chock*", "block + wheel*"] }],
      refuse: [],
      right: "I chock the wheels.", wrong: "I open the doors.",
    },
  ],
};

export const TRANSLATED = {
  title: "El muelle de carga mojado",
  lines: [
    { id: "hello", text: "Hola, soy Yuzu. Un minuto sobre el muelle de carga." },
    { id: "ice", text: "Hay hielo junto al muelle dos. Pase por fuera de los conos, no entre ellos, o se va a caer." },
    { id: "chock", text: "Ponga calzas en las ruedas del camión antes de que alguien entre. Los camiones ruedan." },
  ],
  questions: [
    {
      id: "q-way", text: "Tiene que pasar el muelle dos. ¿Por dónde pasa?",
      points: [{ id: "around", label: "Por fuera de los conos", accept: ["por fuera", "rodeo", "alrededor"] }],
      refuse: ["entre los conos", "brinco"],
      right: "Paso por fuera de los conos.", wrong: "Derecho por el medio.",
    },
    {
      id: "q-wheels", text: "Acaba de llegar un camión. ¿Qué hace antes de entrar?",
      points: [{ id: "chocks", label: "Poner las calzas", accept: ["calza*", "calzo*", "bloque* + rueda*"] }],
      refuse: [],
      right: "Le pongo calzas a las ruedas.", wrong: "Abro las puertas.",
    },
  ],
};
