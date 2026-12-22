import { encode } from "uqr";
import { useMemo, type ReactNode } from "react";
import type { Span } from "../../shared/types";
import { Link } from "../lib/route";

export function Brand() {
  return (
    <Link href="/" className="brand">
      <img src="/yuzu.svg" alt="" width="36" height="36" />
      Toolbox Talk
    </Link>
  );
}

/** Someone's words with the parts that counted marked, and the parts that went wrong. */
export function Marked({ text, spans, wrong = [], lang }: { text: string; spans: Span[]; wrong?: Span[]; lang?: string }) {
  const parts: ReactNode[] = [];
  let at = 0;
  const marks: (Span & { wrong?: true })[] = [];
  for (const span of [...wrong.map((span) => ({ ...span, wrong: true as const })), ...spans].sort((a, b) => a.start - b.start)) {
    const last = marks.at(-1);
    // "Aviso al" and "supervisor" are one stretch to a reader.
    if (last && "wrong" in last === "wrong" in span && !text.slice(last.end, span.start).trim()) last.end = Math.max(last.end, span.end);
    else if (!last || span.start >= last.end) marks.push({ ...span });
  }
  for (const span of marks) {
    parts.push(text.slice(at, span.start), <mark key={span.start} data-wrong={span.wrong}>{text.slice(span.start, span.end)}</mark>);
    at = span.end;
  }
  parts.push(text.slice(at));
  return <span lang={lang}>{parts}</span>;
}

export function QrCode({ value, label }: { value: string; label: string }) {
  const { size, path } = useMemo(() => {
    const code = encode(value, { border: 0, ecc: "M" });
    const cells = code.data.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : [])));
    return { size: code.size, path: cells.join("") };
  }, [value]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className="qr">
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function Notice({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "bad" }) {
  return <p className={`notice notice-${tone}`} role={tone === "bad" ? "alert" : undefined}>{children}</p>;
}

/** The round sticker crews put on a hard hat after an induction. Here it means "signed off". */
export function Sticker({ children }: { children?: ReactNode }) {
  return (
    <span className="sticker">
      <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12.500l4.500 4.500L19 7" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {children}
    </span>
  );
}
