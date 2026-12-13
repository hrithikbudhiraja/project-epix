import { describe, expect, it } from "vitest";
import { applyAttempt, INITIAL_PROGRESS, type ProgressState } from "./progression";

const at = (p: Partial<ProgressState>): ProgressState => ({ ...INITIAL_PROGRESS, status: "in_progress", ...p });
const correct = { isCorrect: true, conceptTag: "c" };
const wrong = { isCorrect: false, conceptTag: "c" };

describe("applyAttempt", () => {
  it("moves not_started to in_progress on first attempt", () => {
    expect(applyAttempt(INITIAL_PROGRESS, correct).next.status).toBe("in_progress");
    expect(applyAttempt(INITIAL_PROGRESS, wrong).next.status).toBe("in_progress");
  });

  it("first correct builds a streak without changing tier", () => {
    const r = applyAttempt(at({ current_tier: 1 }), correct);
    expect(r.next).toMatchObject({ current_tier: 1, consecutive_correct: 1, consecutive_wrong: 0 });
    expect(r.tierChange).toBeNull();
  });

  it("2 consecutive correct -> tier up and streak resets", () => {
    const r = applyAttempt(at({ current_tier: 1, consecutive_correct: 1 }), correct);
    expect(r.next).toMatchObject({ current_tier: 2, consecutive_correct: 0 });
    expect(r.tierChange).toBe("up");
  });

  it("2 consecutive correct at tier 3 -> stays 3 and becomes mastered", () => {
    const r = applyAttempt(at({ current_tier: 3, consecutive_correct: 1 }), correct);
    expect(r.next).toMatchObject({ current_tier: 3, status: "mastered" });
    expect(r.tierChange).toBeNull();
  });

  it("mastery is sticky after a wrong answer", () => {
    const r = applyAttempt(at({ current_tier: 3, status: "mastered" }), wrong);
    expect(r.next.status).toBe("mastered");
  });

  it("a wrong answer resets the correct streak", () => {
    const r = applyAttempt(at({ consecutive_correct: 1 }), wrong);
    expect(r.next).toMatchObject({ consecutive_correct: 0, consecutive_wrong: 1 });
    expect(r.next.weak_concept_tags).toEqual([]); // only added on the tier-down event
  });

  it("2 consecutive wrong -> tier down, weak tag added, review recommended", () => {
    const r = applyAttempt(at({ current_tier: 3, consecutive_wrong: 1, weak_concept_tags: ["x"] }), wrong);
    expect(r.next).toMatchObject({ current_tier: 2, consecutive_wrong: 0, weak_concept_tags: ["c", "x"] });
    expect(r.tierChange).toBe("down");
    expect(r.reviewRecommended).toBe(true);
  });

  it("2 consecutive wrong at tier 1 -> stays 1 but still recommends review", () => {
    const r = applyAttempt(at({ current_tier: 1, consecutive_wrong: 1 }), wrong);
    expect(r.next.current_tier).toBe(1);
    expect(r.tierChange).toBeNull();
    expect(r.reviewRecommended).toBe(true);
    expect(r.next.weak_concept_tags).toEqual(["c"]);
  });

  it("does not duplicate weak tags and caps the list at 5", () => {
    const r = applyAttempt(at({ consecutive_wrong: 1, weak_concept_tags: ["a", "b", "c", "d", "e"] }), wrong);
    expect(r.next.weak_concept_tags).toEqual(["c", "a", "b", "d", "e"]);
    const r2 = applyAttempt(at({ consecutive_wrong: 1, weak_concept_tags: ["a", "b", "d", "e", "f"] }), wrong);
    expect(r2.next.weak_concept_tags).toEqual(["c", "a", "b", "d", "e"]);
  });

  it("a correct answer clears that concept from the weak list", () => {
    const r = applyAttempt(at({ weak_concept_tags: ["c", "x"] }), correct);
    expect(r.next.weak_concept_tags).toEqual(["x"]);
  });
});
