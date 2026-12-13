import { describe, expect, it } from "vitest";
import { parseMath } from "./parse-math";

describe("parseMath", () => {
  it("splits inline and block math from prose", () => {
    expect(parseMath("Solve $x^2 = 4$ now.")).toEqual([
      { type: "text", value: "Solve " },
      { type: "inline", value: "x^2 = 4" },
      { type: "text", value: " now." },
    ]);
    expect(parseMath("Formula: $$x = \\frac{1}{2}$$")).toEqual([
      { type: "text", value: "Formula: " },
      { type: "block", value: "x = \\frac{1}{2}" },
    ]);
  });

  it("keeps an unclosed $ as text", () => {
    expect(parseMath("Costs $5 today")).toEqual([{ type: "text", value: "Costs $5 today" }]);
    expect(parseMath("$$x")).toEqual([{ type: "text", value: "$$x" }]);
  });

  it("treats escaped dollars as literal", () => {
    expect(parseMath("Pay \\$5 and $x$")).toEqual([
      { type: "text", value: "Pay $5 and " },
      { type: "inline", value: "x" },
    ]);
  });

  it("ignores empty math", () => {
    expect(parseMath("a $ $ b")).toEqual([{ type: "text", value: "a $ $ b" }]);
  });

  it("handles empty input", () => {
    expect(parseMath("")).toEqual([]);
  });
});
