import { describe, expect, it } from "vitest";
import { leaksAnswer, normalizeMath } from "./leak-guard";

const q1 = { correctKey: "C", correctOptionLatex: "5,\\ -2", finalStepLatex: "x = 5 \\quad \\text{or} \\quad x = -2" };
const q11 = { correctKey: "D", correctOptionLatex: "13 \\text{ and } 14", finalStepLatex: "13^2 + 14^2 = 169 + 196 = 365" };

describe("normalizeMath", () => {
  it("ignores spacing, braces and frac variants", () => {
    expect(normalizeMath("\\tfrac{3}{2}, \\ -2")).toBe(normalizeMath("\\frac32,-2"));
  });
});

describe("leaksAnswer", () => {
  it("passes a genuine Socratic hint", () => {
    expect(leaksAnswer(["Which two numbers multiply to $-10$ and add up to $-3$? Check the signs you chose."], q1)).toBe(false);
    expect(leaksAnswer(["Try writing the middle term as a sum of two terms. What do you get?"], q1)).toBe(false);
  });

  it("flags the correct option letter", () => {
    expect(leaksAnswer(["The answer is C."], q1)).toBe(true);
    expect(leaksAnswer(["Look again at option C"], q1)).toBe(true);
    expect(leaksAnswer(["You should choose (C)"], q1)).toBe(true);
  });

  it("does not flag other letters or words starting with the letter", () => {
    expect(leaksAnswer(["Option A was a good guess but recheck the signs. Consider the constant term."], q1)).toBe(false);
  });

  it("flags the correct values", () => {
    expect(leaksAnswer(["So the roots are $5, -2$."], q1)).toBe(true);
    expect(leaksAnswer(["Then $x = 5$ works."], q1)).toBe(true);
    expect(leaksAnswer(["The integers are 13 and 14"], q11)).toBe(true);
  });

  it("flags the final working line", () => {
    expect(leaksAnswer(["Check: $13^2 + 14^2 = 169 + 196 = 365$"], q11)).toBe(true);
  });
});
