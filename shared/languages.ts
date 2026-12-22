import type { Lang } from "./types";

export type Language = {
  code: Lang;
  /** What speakers call it. */
  native: string;
  /** What the supervisor sees. */
  english: string;
  /** An AssemblyAI voice recorded in this language, used for the built-in briefings. */
  voice?: string;
  /** Which variety to write in, for the translator. */
  note?: string;
};

/**
 * Languages we offer: each one is covered by AssemblyAI's real-time transcription (so workers can
 * answer in it) and by ElevenLabs v3 on Hedra (so Yuzu can speak it).
 */
export const LANGUAGES: Language[] = [
  { code: "en", native: "English", english: "English", voice: "aai-gregorio" },
  { code: "es", native: "Español", english: "Spanish", voice: "aai-joseadrian", note: "Write the Spanish of Mexican and Central American crews in the US, with usted." },
  { code: "pt", native: "Português", english: "Portuguese", voice: "aai-nelson", note: "Write Brazilian Portuguese." },
  { code: "vi", native: "Tiếng Việt", english: "Vietnamese", voice: "aai-tuan" },
  { code: "zh", native: "中文", english: "Mandarin", voice: "aai-hongbin", note: "Write Mandarin in simplified characters." },
  { code: "ru", native: "Русский", english: "Russian" },
  { code: "ro", native: "Română", english: "Romanian" },
  { code: "ko", native: "한국어", english: "Korean" },
  { code: "fr", native: "Français", english: "French" },
];

/** The five languages the built-in talks ship in. */
export const SAMPLE_LANGUAGES = ["en", "es", "pt", "vi", "zh"] as const;
export type SampleLang = (typeof SAMPLE_LANGUAGES)[number];

const byCode = new Map(LANGUAGES.map((language) => [language.code, language]));

export function language(code: Lang): Language {
  return byCode.get(code) ?? { code, native: code, english: code };
}

export function isSampleLang(code: string): code is SampleLang {
  return (SAMPLE_LANGUAGES as readonly string[]).includes(code);
}
