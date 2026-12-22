/** The five Hedra models behind one talk. Prices are from Hedra's public catalog, December 2026. */
export const MODELS = {
  /** Looks at the photo, reads what the supervisor said and writes the talk. */
  writer: "glm-5.3",
  /** Translates it, then translates it back without seeing the original. */
  translator: "deepseek-v4.1-flash-1017-fast",
  /** Puts Yuzu into the supervisor's own photo. */
  scene: "flux-3-image-klein",
  /** Speaks each line. */
  voice: "elevenlabs-v3",
  /** Makes the picture talk. */
  avatar: "hedra-avatar",
} as const;

/** How long each language model may think first. The writer has no "none" setting. */
export const EFFORT: Record<string, "low" | "none"> = { [MODELS.writer]: "low", [MODELS.translator]: "none" };

/** One voice for every language, so Yuzu sounds like himself in all of them. "Eric" in Hedra's list. */
export const YUZU_VOICE = "voice_18dd853b-b1ea-4d77-b7e1-18f1cf75a1b9";

const VOICE_PER_CHARACTER = 0.1 / 1000;
const AVATAR_PER_SECOND = 0.025; // At 540p, which is plenty on a phone.
const SCENE = 0.009;

/** Roughly how fast people read each script aloud. */
const charactersPerSecond = (lang: string) => (lang === "zh" ? 4.6 : lang === "ko" ? 6.5 : 14);

/** What filming should cost, in US dollars. Writing and translating add a cent or two. */
export function estimateCost(scripts: { language: string; lines: { text: string }[]; questions: { text: string }[] }[]): number {
  let total = SCENE;
  for (const script of scripts) {
    const spoken = [...script.lines, ...script.questions].map((item) => item.text);
    const characters = spoken.join("").length;
    const seconds = characters / charactersPerSecond(script.language) + spoken.length * 0.7;
    total += characters * VOICE_PER_CHARACTER + seconds * AVATAR_PER_SECOND;
  }
  return total;
}
