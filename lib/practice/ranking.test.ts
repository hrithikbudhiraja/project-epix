import { describe, expect, it } from "vitest";
import { pickNextQuestion, tierSearchOrder, type Candidate } from "./ranking";

const q = (id: string, tier: number, concept_tag = "x"): Candidate => ({ id, tier, concept_tag });
const pool = [q("a1", 1), q("a2", 1, "weak"), q("b1", 2), q("b2", 2), q("c1", 3)];
const first = () => 0; // deterministic rng: always pick index 0

describe("tierSearchOrder", () => {
  it("prefers the current tier, then nearest, lower first", () => {
    expect(tierSearchOrder(1)).toEqual([1, 2, 3]);
    expect(tierSearchOrder(2)).toEqual([2, 1, 3]);
    expect(tierSearchOrder(3)).toEqual([3, 2, 1]);
  });
});

describe("pickNextQuestion", () => {
  it("picks from the current tier", () => {
    const r = pickNextQuestion(pool, { tier: 2, weakTags: [], attemptedIds: new Set(), rng: first });
    expect(r).toEqual({ question: q("b1", 2), servedTier: 2 });
  });

  it("prioritises weak concepts within the tier", () => {
    const r = pickNextQuestion(pool, { tier: 1, weakTags: ["weak"], attemptedIds: new Set(), rng: first });
    expect(r?.question.id).toBe("a2");
  });

  it("skips questions already attempted", () => {
    const r = pickNextQuestion(pool, { tier: 2, weakTags: [], attemptedIds: new Set(["b1"]), rng: first });
    expect(r?.question.id).toBe("b2");
  });

  it("falls back to the nearest tier (lower first) when the tier is exhausted", () => {
    const r = pickNextQuestion(pool, { tier: 2, weakTags: [], attemptedIds: new Set(["b1", "b2"]), rng: first });
    expect(r).toMatchObject({ servedTier: 1 });
  });

  it("falls back upward when lower tiers are exhausted too", () => {
    const r = pickNextQuestion(pool, { tier: 1, weakTags: [], attemptedIds: new Set(["a1", "a2"]), rng: first });
    expect(r).toMatchObject({ servedTier: 2 });
  });

  it("returns null when every question has been attempted", () => {
    const all = new Set(pool.map((p) => p.id));
    expect(pickNextQuestion(pool, { tier: 1, weakTags: [], attemptedIds: all })).toBeNull();
  });

  it("randomises among equally ranked questions", () => {
    const seen = new Set<string>();
    for (const r of [0, 0.99]) {
      seen.add(pickNextQuestion(pool, { tier: 2, weakTags: [], attemptedIds: new Set(), rng: () => r })!.question.id);
    }
    expect(seen).toEqual(new Set(["b1", "b2"]));
  });
});
