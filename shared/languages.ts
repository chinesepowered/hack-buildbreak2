import type { Lang } from "./types";

export type Language = {
  code: Lang;
  /** What speakers call it. */
  native: string;
  /** What the supervisor sees. */
  english: string;
  /** An AssemblyAI voice recorded in this language, used for the built-in briefings. */
  voice?: string;
};

/**
 * Languages we offer: each one is covered by AssemblyAI's real-time transcription (so workers can
 * answer in it) and by ElevenLabs v3 on Hedra (so Yuzu can speak it).
 */
export const LANGUAGES: Language[] = [
  { code: "en", native: "English", english: "English", voice: "aai-gregorio" },
  { code: "es", native: "Español", english: "Spanish", voice: "aai-joseadrian" },
  { code: "pt", native: "Português", english: "Portuguese", voice: "aai-nelson" },
  { code: "vi", native: "Tiếng Việt", english: "Vietnamese", voice: "aai-tuan" },
  { code: "zh", native: "中文", english: "Mandarin", voice: "aai-hongbin" },
  { code: "yue", native: "廣東話", english: "Cantonese" },
  { code: "ru", native: "Русский", english: "Russian" },
  { code: "ro", native: "Română", english: "Romanian" },
  { code: "ar", native: "العربية", english: "Arabic" },
  { code: "hi", native: "हिन्दी", english: "Hindi" },
  { code: "ko", native: "한국어", english: "Korean" },
  { code: "fr", native: "Français", english: "French" },
  { code: "tr", native: "Türkçe", english: "Turkish" },
  { code: "it", native: "Italiano", english: "Italian" },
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
