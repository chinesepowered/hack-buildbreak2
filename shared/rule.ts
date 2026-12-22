/**
 * The version of the sign-off rule. Every answer stores it, so a record can always say which rule
 * judged it. A test fails if the rule changes without a new version here.
 */
export const RULE = {
  version: "v3",
  files: ["shared/answerCheck.ts", "shared/answerWords.ts"],
  sha256: "a4052570e37345763cf0a160164b01d0ac0423bac58316903544cc326d248ecd",
};
