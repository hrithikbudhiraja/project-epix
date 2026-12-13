import { describe, expect, it } from "vitest";
import { stepDurationInFrames } from "./timing";

describe("stepDurationInFrames", () => {
  it("uses ~4 s when there is no audio", () => {
    expect(stepDurationInFrames(null)).toBe(120);
    expect(stepDurationInFrames(0)).toBe(120);
    expect(stepDurationInFrames(Number.NaN)).toBe(120);
  });

  it("follows the audio length plus a 0.5 s pad", () => {
    expect(stepDurationInFrames(5)).toBe(165); // 5.5 s * 30
    expect(stepDurationInFrames(3.01)).toBe(106); // ceil(3.51 * 30)
  });

  it("never goes below 2.5 s", () => {
    expect(stepDurationInFrames(0.4)).toBe(75);
  });
});
