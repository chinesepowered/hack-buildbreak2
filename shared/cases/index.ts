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
  /**
   * Who wrote it: us while fixing the rule, a reviewer who set out to break version 1 and never saw
   * version 2, or one of two reviewers who wrote what a crew would say and never saw the rule at all.
   */
  by: "us" | "reviewer" | "crew" | "crew2";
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
          "me tire|on se tire|me casse|on se casse|me barre|on se barre|me sauve|on se sauve|dégage|dégager|décampe|déguerpis|file de là|décriss*|crisse mon camp|sacre mon camp|m en vais de là",
          "suis en haut|serai en haut|sois en haut|sommes en haut|on est en haut|suis à l abri",
          "quitte|quitter|quittons + tranchée|trou|fouille|zone|endroit", "remonte|remonter|remontons",
          "grimpe|monte|prends + échelle",
        ] },
        { id: "tell", label: "Prévenir le chef", en: "Tell the supervisor", accept: [
          "dis|dit|disons|dire|dirai|dirais|parle|parler*|parlons|appelle*|appeler|appelons|cherche*|cherchons|vais voir|va voir|allons voir|trouve*|demande*|téléphone*|crie|crier|gueule|sonne|passe un coup de fil|fais signe + chef|cheffe|superviseur|contremaître|surintendant|patron|patronne|responsable|conducteur|chargé|sécurité|foreman|boss|super",
          "préviens|prévenir|prévient|prévenez|prévenons|préviendr*|prévenu", "avertis*|avertit|averti|avertir*|avise*|avisons", "signale*|signalons", "alerte*|alertons", "informe*|informons",
          "le dis|lui dis|leur dis|l appelle|le préviens|la préviens|les préviens",
        ] },
      ],
      refuse: ["continue|continuer", "finis|finir|termine|terminer", "si|quand + grand|grandit|pire|grave|empire", "si|quand|dès que + dit|disent|demande|demandent|autorise|ordonne", "prends|ramasse|range|sors + outils|matériel|affaires", "reste|rester|attends|attendre + dedans|dans la tranchée|dans le trou|en bas|sur place"],
    },
  },
  ro: {
    "how-far": { points: [feet(["2 picioare", "2 feet", "24 inci", "24 inchi", "24 țoli", "24 țol", "60 centimetri", "60 cm"])] },
    "see-crack": {
      inOrder: true,
      points: [
        { id: "get-out", label: "Ies mai întâi", en: "Get out first", accept: [
          "ies|iese|ieși|ieșim|ieșiți|ieșit|ieșind", "afară", "evacu*", "părăs* + șanț*|zon*|groap*|locul", "plec + șanț*|groap*|de acolo|de aici|imediat|repede",
          "urc|urcăm|urcat", "fug|fugim|sar|o iau la fugă + șanț*|groap*|afară|de acolo", "mă car|ne cărăm|o șterg|o tai|mă retrag|sunt sus|sunt afară|la suprafață",
        ] },
        { id: "tell", label: "Anunț șeful", en: "Tell the supervisor", accept: [
          "spun*|spus|zic|zicem|zis|vorbesc|vorbim|sun|sunăm|sunat|chem*|caut*|întreb*|strig*|dau de știre|dau de veste|telefonez|anunț* + șef*|supervizor*|maistru*|maistrul*|inginer*|diriginte*|responsabil*|coordonator*|patron*|foreman*|boss*",
          "anunț*", "raportez|raport|raporta*|raportăm", "informez|informa*|informăm", "avertizez|avertiz*", "îi spun|îi zic|le spun|le zic",
        ] },
      ],
      refuse: ["continui|continua|continuăm", "termin|termină|terminăm|termina", "dacă|când + mare|rău|grav|crește", "dacă|când + îmi spune|îmi zice|mi se spune|spune șeful|zice șeful|șeful spune|șeful zice", "iau|adun|strâng|scot + scule*|unelte*|lucrurile", "rămân|stau|aștept + acolo|în șanț|înăuntru|jos|pe loc"],
    },
  },
  ru: {
    "how-far": { points: [feet(["2 фута", "2 футов", "2 футах", "24 дюйма", "24 дюймов", "60 сантиметров", "60 см"])] },
    "see-crack": {
      inOrder: true,
      points: [
        { id: "get-out", label: "Сначала выйти", en: "Get out first", accept: [
          "выхо*|выйт*|выйд*|вышел|вышла|вылез*|вылаз*|вылаж*|выскак*|выскоч*|выбира*|выбер*|выбрат*|выбег*|выбеж*|эваку*", "наружу|наверх",
          "покида*|покин* + транше*|зон*|место|ям*", "ухожу|уходим|уйти|уйду + транше*|ям*|оттуда|отсюда|сразу|немедленно", "поднима* + лестниц*|наверх", "бегом|бегу|валю|валим|сваливаю|сматываюсь|убегаю|тикаю|драпаю + оттуда|отсюда|наверх|наружу|из ямы|из траншеи", "сваливаю|сваливаем|смываюсь|ноги в руки|делаю ноги",
        ] },
        { id: "tell", label: "Сообщить бригадиру", en: "Tell the supervisor", accept: [
          "говор*|скаж*|сказ*|спрос*|спрош*|спрашив*|зову|зовём|позов*|позва*|звон*|позвон*|ищу|найду|иду|пойду|схожу|подойду|бегу|бегом|побегу|обращ*|крик*|крич*|набер* + бригадир*|начальник*|начальств*|прораб*|мастер*|старш*|босс*|шеф*|супервайзер*|форман*|инженер*|главн*",
          "бригадир*|начальник*|начальств*|прораб*|мастер*|старш*|босс*|шеф*|супервайзер*|форман*|инженер*|главн* + говор*|скаж*|сказ*|зову|позов*|звон*|позвон*|крик*",
          "сообщ*", "дам знать|дать знать|даю знать", "доклад*|долож*", "предупре*", "уведом*", "рассказ*|расскаж*", "передаю|передам", "ему говорю|ему скажу|говорю ему|скажу ему",
        ] },
      ],
      refuse: ["продолж*", "закончу|закончить|заканчиваю|докопаю|доделаю|доделать", "если|когда + больш*|сильн*|хуже|серьёзн*|вырастет", "если|когда|пока не + скажут|скажет|велят|велит|прикажут|прикажет|разрешат|разрешит", "забер*|собер*|собира*|возьму + инструмент*|вещи", "остаюсь|останусь|остаться|жду|подожду|стою + там|внутри|внизу|в траншее|на месте"],
    },
  },
  ko: {
    "how-far": { points: [feet(["2피트", "2자", "24인치", "60센티", "60센치", "60센티미터", "60 cm"])] },
    "see-crack": {
      inOrder: true,
      points: [
        { id: "get-out", label: "먼저 나가기", en: "Get out first", accept: [
          "나가*|나갑니다|나갈*|나간*|나갔*|나와*|나온*|나왔*|나옵니다|나올*|나오고*|나오면*|나오자마자|나오는*|나오니*", "빠져나*|뛰쳐나*|뛰어나*|튀어나*", "대피*", "밖으로", "올라가*|올라와*|올라갑니다|올라옵니다", "탈출*", "벗어나*|벗어납니다",
        ] },
        { id: "tell", label: "감독관에게 말하기", en: "Tell the supervisor", accept: [
          "감독*|반장*|소장*|십장*|관리자*|책임자*|팀장*|포맨*|슈퍼바이저*|보스*|사장*|대리*|과장*|기사님*|오야지*|안전관리*|안전담당*|안전팀* + 말*|알*|얘기*|이야기*|전화*|연락*|부르*|부릅*|부른*|부를*|불러*|불렀*|찾*|보고*|신고*|전하*|전달*|소리*",
          "보고해*|보고합니다|보고하*|보고할*|보고드*", "신고해*|신고합니다|신고하*|신고할*", "알려*|알립니다|알리*", "말씀드*", "말해*|말하*|말합*|말할*|얘기해*",
        ] },
      ],
      refuse: ["계속", "나가라고*|나오라고*|대피하라고*|시키면*", "다 파*|다 하*|끝내*|마치*|마무리*", "공구*|연장*|도구*|장비* + 챙*|가지*|치우*|꺼내*", "안에 있*|그냥 있*|가만히 있*|기다려*|기다립니다|기다리*"],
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
