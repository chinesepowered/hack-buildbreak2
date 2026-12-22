/**
 * The version of the sign-off rule. Every answer stores it, so a record can always say which rule
 * judged it. A test fails if the rule changes without a new version here.
 */
export const RULE = {
  version: "v2",
  files: ["shared/answerCheck.ts", "shared/answerWords.ts"],
  sha256: "7a0b1d9c32632a9850b3b005b0202570dd60bdb1793c82fbecc0ee905b816276",
};
