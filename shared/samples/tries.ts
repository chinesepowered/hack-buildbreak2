import type { SampleLang } from "../languages";

/** Answers to try against the sign-off rule, with what they say in English. A test checks each result. */
export type Try = { said: string; en?: string; passes: boolean };

export const TRIES: Record<"see-crack" | "how-far", Record<SampleLang, Try[]>> = {
  "see-crack": {
    en: [
      { said: "I tell my supervisor, then I get out.", passes: false },
      { said: "I get out, then I tell my supervisor.", passes: true },
      { said: "I don't have to get out. I call the foreman.", passes: false },
      { said: "I finish digging, then I get out and tell my boss.", passes: false },
    ],
    es: [
      { said: "Le digo al mayordomo y luego salgo.", en: "I tell the foreman and then I get out.", passes: false },
      { said: "Me salgo y le digo al mayordomo.", en: "I get out and tell the foreman.", passes: true },
      { said: "No tengo que salir, le aviso al jefe.", en: "I don't have to get out, I tell the boss.", passes: false },
      { said: "Termino de cavar, luego salgo y aviso.", en: "I finish digging, then I get out and report it.", passes: false },
    ],
    pt: [
      { said: "Aviso o encarregado e depois saio.", en: "I tell the foreman and then I get out.", passes: false },
      { said: "Eu saio e aviso o encarregado.", en: "I get out and tell the foreman.", passes: true },
      { said: "Não é necessário sair, aviso o chefe.", en: "There's no need to get out, I tell the boss.", passes: false },
      { said: "Termino de cavar, depois saio e aviso.", en: "I finish digging, then I get out and report it.", passes: false },
    ],
    vi: [
      { said: "Tôi báo cho giám sát rồi ra ngoài.", en: "I tell the supervisor, then go outside.", passes: false },
      { said: "Tôi ra ngoài trước, rồi báo cho giám sát.", en: "I go outside first, then tell the supervisor.", passes: true },
      { said: "Không cần ra ngoài, tôi báo cho sếp.", en: "No need to go outside, I tell the boss.", passes: false },
      { said: "Tôi làm xong rồi ra ngoài báo giám sát.", en: "I finish up, then go outside and tell the supervisor.", passes: false },
    ],
    zh: [
      { said: "先告诉主管，然后出来。", en: "First tell the supervisor, then come out.", passes: false },
      { said: "先出来，然后告诉主管。", en: "First come out, then tell the supervisor.", passes: true },
      { said: "不用出来，告诉主管就行。", en: "No need to come out, telling the supervisor is enough.", passes: false },
      { said: "干完再出来，告诉主管。", en: "Finish the job, then come out and tell the supervisor.", passes: false },
    ],
  },
  "how-far": {
    en: [
      { said: "Less than two feet.", passes: false },
      { said: "At least two feet.", passes: true },
      { said: "One or two feet.", passes: false },
      { said: "Nothing closer than two feet.", passes: true },
    ],
    es: [
      { said: "Menos de dos pies.", en: "Less than two feet.", passes: false },
      { said: "A dos pies del borde, mínimo.", en: "Two feet from the edge, minimum.", passes: true },
      { said: "Uno o dos pies.", en: "One or two feet.", passes: false },
      { said: "No menos de dos pies.", en: "No less than two feet.", passes: true },
    ],
    pt: [
      { said: "Menos de dois pés.", en: "Less than two feet.", passes: false },
      { said: "Pelo menos dois pés.", en: "At least two feet.", passes: true },
      { said: "Um ou dois pés.", en: "One or two feet.", passes: false },
      { said: "Nunca menos de dois pés.", en: "Never less than two feet.", passes: true },
    ],
    vi: [
      { said: "Dưới hai feet.", en: "Under two feet.", passes: false },
      { said: "Ít nhất hai feet.", en: "At least two feet.", passes: true },
      { said: "Một hai feet.", en: "One or two feet.", passes: false },
      { said: "Không dưới hai feet.", en: "Not under two feet.", passes: true },
    ],
    zh: [
      { said: "不到两英尺。", en: "Less than two feet.", passes: false },
      { said: "至少两英尺。", en: "At least two feet.", passes: true },
      { said: "一两英尺。", en: "One or two feet.", passes: false },
      { said: "不少于两英尺。", en: "No less than two feet.", passes: true },
    ],
  },
};
