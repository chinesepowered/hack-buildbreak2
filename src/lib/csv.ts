import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { language } from "../../shared/languages";
import { problems } from "./reasons";

export type TalkRecord = NonNullable<FunctionReturnType<typeof api.talks.record>>;

/** One row per answer, so nothing a worker said is summarised away. */
export function recordToCsv(record: TalkRecord): string {
  const rows: (string | number)[][] = [[
    "name", "practice", "language", "result", "signed_at", "signed_by", "question", "their_words", "facts_covered", "facts_missed", "answered_at", "rule_version",
  ]];
  for (const member of record.crew) {
    const who = [
      member.name, member.practice ? "yes" : "no", language(member.language).english, member.status,
      member.signedAt ? new Date(member.signedAt).toISOString() : "", member.signedBy ?? "",
    ];
    if (!member.answers.length) rows.push([...who, "", "", "", "", "", ""]);
    for (const answer of member.answers) {
      rows.push([
        ...who, answer.question, answer.transcript,
        answer.hits.map((hit) => hit.en).join("; "), problems(answer).join("; "),
        new Date(answer.at).toISOString(), answer.rule,
      ]);
    }
  }
  return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

function cell(value: string | number): string {
  let text = String(value);
  // A name like "=HYPERLINK(...)" must stay text when the sheet opens in a spreadsheet.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function download(name: string, text: string, type: string) {
  // The mark at the front makes Excel read the accents correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
