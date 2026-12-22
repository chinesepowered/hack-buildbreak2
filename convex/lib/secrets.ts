const SECRET = /^[A-Za-z0-9_-]{32,64}$/;

/**
 * Browsers make their own keys and we keep only the SHA-256, so nobody can open a talk with what is
 * in the database. Returns null for anything that doesn't look like a key.
 */
export async function hashSecret(secret: string): Promise<string | null> {
  return SECRET.test(secret) ? sha256Hex(new TextEncoder().encode(secret)) : null;
}

export async function sha256Hex(bytes: BufferSource): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", bytes));
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!/^([0-9a-f]{2})+$/i.test(hex)) return null;
  return Uint8Array.from(hex.match(/../g)!, (pair) => parseInt(pair, 16));
}

export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}
