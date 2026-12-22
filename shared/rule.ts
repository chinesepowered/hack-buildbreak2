/**
 * The version of the sign-off rule in answerCheck.ts. Every talk stores it, so a record can always
 * say which rule judged an answer. A test fails if the rule changes without a new version here, and
 * `pnpm rule:history` shows the prompt behind each version.
 */
export const RULE = {
  version: "v1",
  sha256: "7e9ab6acf21c39d9770f174730d2c64866c1a2e0b0ae3bdd95f610c21a2b8754",
};
