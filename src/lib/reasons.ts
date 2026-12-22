import type { Span, Why } from "../../shared/types";

/** Why a fact didn't count, for the supervisor. A fact nobody mentioned needs no explanation. */
const REASONS: Record<Why, string> = {
  unsaid: "",
  denied: "said no to it",
  maybe: "only as a maybe",
  limit: "got the limit wrong",
  order: "in the wrong order",
};

type Judged = { transcript: string; missed: { en: string; why: Why; spans: Span[] }[]; ruledOut: Span[] };

/** What was missing from an answer, one line each. */
export function problems({ transcript, missed, ruledOut }: Judged): string[] {
  return [
    ...missed.map(({ en, why }) => (REASONS[why] ? `${en}: ${REASONS[why]}` : en)),
    ...ruledOut.map((span) => `Can't include “${transcript.slice(span.start, span.end)}”`),
  ];
}

/** The words to mark as wrong: what came close, and what ruled the answer out. */
export function wrongWords({ missed, ruledOut }: { missed: { spans: Span[] }[]; ruledOut: Span[] }): Span[] {
  return [...ruledOut, ...missed.flatMap((miss) => miss.spans)];
}
