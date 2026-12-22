import { MOUTH_FPS, type Cue } from "../../shared/types";

type Options = {
  /** The mouth track that belongs to this recording. */
  mouth?: string;
  onMouth?: (open: number) => void;
  /** Which word of `cue` is being spoken. -1 before the first one. */
  cue?: Cue;
  onWord?: (index: number) => void;
  done: () => boolean;
};

/** Follows a playing element until `done`, moving the mouth and the highlighted word with it. */
export function follow(target: HTMLMediaElement, { mouth, onMouth, cue, onWord, done }: Options): Promise<void> {
  return new Promise((resolve) => {
    let open = 0;
    let last = -2;
    let frame = 0;
    const tick = () => {
      const now = target.currentTime * 1000;
      if (mouth && onMouth) {
        const level = target.paused ? 0 : Number(mouth[Math.floor((now / 1000) * MOUTH_FPS)] ?? 0) / 9;
        open += (level - open) * (level > open ? 0.55 : 0.3);
        onMouth(open);
      }
      if (cue && onWord) {
        const index = cue.words.findLastIndex((word) => now >= word.s - 40);
        if (index !== last) onWord((last = index));
      }
      if (done()) {
        target.removeEventListener("timeupdate", check);
        cancelAnimationFrame(frame);
        onMouth?.(0);
        resolve();
      } else frame = requestAnimationFrame(tick);
    };
    // Frames stop while a tab is hidden, so the media's own clock also ends the line on time.
    const check = () => {
      if (!done()) return;
      cancelAnimationFrame(frame);
      tick();
    };
    target.addEventListener("timeupdate", check);
    tick();
  });
}
