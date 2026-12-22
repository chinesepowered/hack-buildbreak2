const files = new Map<string, Promise<string>>();

/**
 * Downloads a recording whole and gives an address to play it from. iPhones only play media that a
 * server can send in pieces, and our static host sends whole files.
 */
export function sound(url: string): Promise<string> {
  let file = files.get(url);
  if (!file) {
    file = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return URL.createObjectURL(await response.blob());
    });
    file.catch(() => files.delete(url)); // So the next attempt downloads it again.
    files.set(url, file);
  }
  return file;
}

/** Puts a recording in a player. */
export async function load(target: HTMLMediaElement, url: string) {
  const file = await sound(url);
  if (target.src !== file) target.src = file;
}

/** Ten milliseconds of nothing. */
const SILENCE = "data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";

/** Call this inside a tap. iPhones let a player make sound later only if it has played during one. */
export function unlock(target: HTMLMediaElement) {
  target.src = SILENCE;
  void target.play().catch(() => {});
}
