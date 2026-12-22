/**
 * The version of the sign-off rule. Every answer stores it, so a record can always say which rule
 * judged it. A test fails if the rule changes without a new version here.
 */
export const RULE = {
  version: "v5",
  files: ["shared/answerCheck.ts", "shared/answerWords.ts"],
  sha256: "7946b3d35e999b9e5944f6834c6ab9cbfe0348e6e076379876852099c191d62f",
};
