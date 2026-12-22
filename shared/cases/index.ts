import { isSampleLang } from "../languages";
import { sampleScript, type SampleId } from "../samples";
import type { Question } from "../types";
import list from "./cases.json";

/** Answers with the result they should get, right and wrong, in every language we offer. */
export type Case = {
  lang: string;
  talk: SampleId;
  question: string;
  said: string;
  english?: string;
  expect: "pass" | "refuse";
  /** Who wrote it: us while fixing the rule, or a reviewer who had only seen version 1. */
  by: "us" | "reviewer";
};

export const CASES = list as Case[];

/** Fact lists for languages the built-in talks don't have, written the way a new talk gets them. */
const EXTRA: Record<string, Record<string, Pick<Question, "points" | "inOrder" | "refuse">>> = {
  fr: {
    "how-far": { points: [feet(["2 pieds", "24 pouces", "60 centimètres", "60 cm"])] },
    "see-crack": {
      inOrder: true,
      points: [
        { id: "get-out", label: "Sortir d'abord", en: "Get out first", accept: [
          "sors|sort|sortir|sortez|sortons|sorte|sorti|sortie", "dehors", "évacu*", "hors de la tranchée|hors du trou",
          "quitte|quitter|quittons + tranchée|trou|fouille|zone|endroit", "remonte|remonter|remontons",
          "grimpe|monte|prends + échelle",
        ] },
        { id: "tell", label: "Prévenir le chef", en: "Tell the supervisor", accept: [
          "dis|dire|parle|parler|appelle|appeler|cherche|chercher|vais voir|va voir|trouve|trouver|demande|téléphone + chef|superviseur|contremaître|patron|responsable|boss",
          "préviens|prévenir|prévient|prévenez|prévenons|prévenu", "avertis*|avertir|avise|aviser", "signale|signaler", "alerte|alerter", "informe|informer",
          "le dis|lui dis|leur dis",
        ] },
      ],
      refuse: ["continue|continuer + travailler|travail|creuser|bosser", "finis|finir|termine|terminer + travail|creuser|trou|tranchée|boulot", "reste|rester|attends|attendre + dedans|dans la tranchée|dans le trou|en bas|sur place"],
    },
  },
  ro: {
    "how-far": { points: [feet(["2 picioare", "2 feet", "24 inci", "60 centimetri", "60 cm"])] },
    "see-crack": {
      inOrder: true,
      points: [
        { id: "get-out", label: "Ies mai întâi", en: "Get out first", accept: [
          "ies|iese|ieși|ieșim|ieșiți|ieșit|ieșind", "afară", "evacu*", "părăs* + șanț*|zon*|groap*|locul", "plec + șanț*|groap*|de acolo|de aici|imediat|repede",
          "urc + scar*|sus|afară",
        ] },
        { id: "tell", label: "Anunț șeful", en: "Tell the supervisor", accept: [
          "spun|zic|vorbesc|sun|chem|caut|întreb|strig + șef*|supervizor*|maistru*|maistrul*|responsabil*|boss*",
          "anunț|anunța|anunțăm|anunțați", "raportez|raporta|raportăm", "informez|informa", "avertizez|avertiza", "îi spun|îi zic|le spun|le zic",
        ] },
      ],
      refuse: ["continui|continua + lucr*|sap*|treab*|munc*", "termin|terminăm|termina + de|lucr*|săp*|treab*", "rămân|stau|aștept + acolo|în șanț|înăuntru|jos|pe loc"],
    },
  },
  ru: {
    "how-far": { points: [feet(["2 фута", "2 футов", "2 футах", "24 дюйма", "24 дюймов", "60 сантиметров", "60 см"])] },
    "see-crack": {
      inOrder: true,
      points: [
        { id: "get-out", label: "Сначала выйти", en: "Get out first", accept: [
          "выхо*|выйт*|выйд*|вышел|вышла|вылез*|вылаз*|выбира*|выбер*|выбрат*|выбег*|выбеж*|эваку*", "наружу|наверх",
          "покида*|покин* + транше*|зон*|место|ям*", "ухожу|уходим|уйти|уйду + транше*|ям*|оттуда|отсюда|сразу|немедленно", "поднима* + лестниц*|наверх",
        ] },
        { id: "tell", label: "Сообщить бригадиру", en: "Tell the supervisor", accept: [
          "говорю|говорим|скаж*|сказать|зову|позову|позвать|звоню|позвон*|ищу|иду|обращ* + бригадир*|начальник*|прораб*|мастер*|старш*|босс*|шеф*|супервайзер*",
          "сообщ*", "доклад*|долож*", "предупре*", "уведом*", "ему говорю|ему скажу|говорю ему|скажу ему",
        ] },
      ],
      refuse: ["продолж* + работ*|копа*", "закончу|закончить|докопаю|доделаю|доделать", "остаюсь|останусь|остаться|жду|подожду|стою + там|внутри|внизу|в траншее|на месте"],
    },
  },
  ko: {
    "how-far": { points: [feet(["2피트", "24인치", "60센티", "60센티미터", "60 cm"])] },
    "see-crack": {
      inOrder: true,
      points: [
        { id: "get-out", label: "먼저 나가기", en: "Get out first", accept: [
          "나가*|나갑니다|나갈*|나간*|나와*|나온*|나옵니다|나올*", "빠져나*", "대피*", "밖으로", "올라가*|올라와*|올라갑니다|올라옵니다", "탈출*", "벗어나*|벗어납니다",
        ] },
        { id: "tell", label: "감독관에게 말하기", en: "Tell the supervisor", accept: [
          "감독*|반장*|소장*|관리자*|책임자*|팀장* + 말*|알*|얘기*|이야기*|전화*|연락*|부르*|불러*|찾*",
          "보고해*|보고합니다|보고하*|보고할*|보고드*", "신고해*|신고합니다|신고하*|신고할*", "알려*|알립니다|알리*", "말씀드*",
        ] },
      ],
      refuse: ["계속 + 일*|작업*|파*", "다 파고|다 하고|끝내고|마치고|마무리하고", "안에 있*|그냥 있*|가만히 있*|기다려*|기다립니다|기다리*"],
    },
  },
};

function feet(accept: string[]): Question["points"][number] {
  return { id: "two-feet", label: "At least two feet", en: "At least two feet", limit: "min", accept };
}

/** The question a case answers. */
export function questionOf({ lang, talk, question }: Pick<Case, "lang" | "talk" | "question">): Pick<Question, "points" | "inOrder" | "refuse"> {
  const found = isSampleLang(lang)
    ? sampleScript(talk, lang).questions.find((item) => item.id === question)
    : EXTRA[lang]?.[question];
  if (!found) throw new Error(`No question ${question} in ${lang}`);
  return found;
}
