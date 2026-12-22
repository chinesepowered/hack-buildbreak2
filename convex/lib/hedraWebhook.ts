import { fromBase64, fromHex, sha256Hex } from "./secrets";

/** From GET https://api.hedra.com/v3/webhooks/public-key. The same key signs for every account. */
const HEDRA_PUBLIC_KEY = "+TUnBY9v1joWeAJsrak2+PQidiiaxPGVFDFPlKdMWwY=";
const MAX_AGE_SECONDS = 5 * 60;

export type Delivery = { id: string; event: string; redelivery: boolean };

/**
 * Checks that a delivery really came from Hedra, following
 * https://www.hedra.com/docs/pages/developer/v3/webhooks. Null means "don't trust it".
 */
export async function verifyDelivery(
  headers: Headers,
  body: ArrayBuffer,
  now: number,
  publicKey: string = HEDRA_PUBLIC_KEY,
): Promise<Delivery | null> {
  const header = (name: string) => headers.get(`x-hedra-webhook-${name}`) ?? "";
  const [timestamp, id, event, redelivery] = ["timestamp", "id", "event", "redelivery"].map(header);
  const signature = fromHex(header("signature"));
  if (!signature || !id || !/^\d+$/.test(timestamp)) return null;
  if (Math.abs(now / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return null;

  const signed = [timestamp, id, event, redelivery, await sha256Hex(body)].join("\n");
  const key = await crypto.subtle.importKey("raw", fromBase64(publicKey), { name: "Ed25519" }, false, ["verify"]);
  const valid = await crypto.subtle.verify({ name: "Ed25519" }, key, signature, new TextEncoder().encode(signed));
  return valid ? { id, event, redelivery: redelivery === "true" } : null;
}
