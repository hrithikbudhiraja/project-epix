/**
 * Detects whether tutor text gives away a question's final answer.
 * Used on every hint, and on doubts about questions the student hasn't answered yet.
 */

/** Canonical form for comparing LaTeX/plain math loosely. */
export function normalizeMath(s: string): string {
  return s
    .toLowerCase()
    .replace(/\\[td]frac/g, "\\frac")
    .replace(/\\(left|right|displaystyle|quad|qquad)/g, "")
    .replace(/\\[,;:! ]/g, "")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/[{}$\s]/g, "");
}

/** Splits an option like "5,\ -2" or "13 \text{ and } 14" into its values. */
function optionParts(optionLatex: string): string[] {
  return optionLatex
    .split(/,|\\text\{\s*and\s*\}|\band\b/)
    .map(normalizeMath)
    .filter((p) => p.length > 0);
}

export type AnswerFacts = {
  correctKey: string; // "A".."D"
  correctOptionLatex: string;
  finalStepLatex?: string | null;
};

export function leaksAnswer(texts: string[], facts: AnswerFacts): boolean {
  const key = facts.correctKey.toUpperCase();
  const optionNorm = normalizeMath(facts.correctOptionLatex);
  const finalNorm = facts.finalStepLatex ? normalizeMath(facts.finalStepLatex) : "";
  const parts = optionParts(facts.correctOptionLatex);

  const letterPatterns = [
    new RegExp(`\\boption\\s*\\(?${key}\\)?(?![a-z])`, "i"),
    new RegExp(`\\b(answer|choice|choose|pick|select)\\s*(is|:|=|would be|should be)?\\s*\\(?${key}\\)?(?![a-z])`, "i"),
    new RegExp(`\\(${key}\\)`),
  ];

  return texts.some((raw) => {
    if (letterPatterns.some((re) => re.test(raw))) return true;
    const t = normalizeMath(raw);
    if (optionNorm.length >= 2 && t.includes(optionNorm)) return true;
    if (finalNorm.length >= 6 && t.includes(finalNorm)) return true;
    // "x = 5" style statements of any root/value of the correct option
    return parts.some((p) => p.length >= 1 && (t.includes(`x=${p}`) || t.includes(`=${p}.`) || t.endsWith(`=${p}`)));
  });
}
