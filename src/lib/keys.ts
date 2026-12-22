/** 192 random bits. Made here, so the server only ever sees it to hash it. */
export function makeKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_");
}

/** A worker's pass for one talk, so a locked phone or a reload doesn't lose their place. */
const passName = (code: string) => `toolbox-talk:${code}`;

export function readPass(code: string): string | null {
  try {
    return localStorage.getItem(passName(code));
  } catch {
    return null; // Private windows can block storage. The talk still works until a reload.
  }
}
export function savePass(code: string, token: string) {
  try {
    localStorage.setItem(passName(code), token);
  } catch {
    /* See readPass. */
  }
}
export function dropPass(code: string) {
  try {
    localStorage.removeItem(passName(code));
  } catch {
    /* See readPass. */
  }
}
