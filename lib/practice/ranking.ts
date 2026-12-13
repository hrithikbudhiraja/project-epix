import type { Tier } from "@/lib/types/domain";

export type Candidate = { id: string; tier: number; concept_tag: string };

/**
 * Tiers to try, in order, starting at `tier`: nearest first, lower before
 * higher on ties (an easier question beats a harder one when a tier runs dry).
 * e.g. 2 -> [2, 1, 3], 3 -> [3, 2, 1], 1 -> [1, 2, 3].
 */
export function tierSearchOrder(tier: Tier): Tier[] {
  return ([1, 2, 3] as Tier[]).sort(
    (a, b) => Math.abs(a - tier) - Math.abs(b - tier) || a - b,
  );
}

/**
 * Picks the next unseen question:
 * 1. the student's current tier, falling back to the nearest tier when exhausted;
 * 2. within that tier, questions on a weak concept first;
 * 3. random tie-break so classmates get different questions.
 * Returns null when every candidate has been attempted.
 */
export function pickNextQuestion<T extends Candidate>(
  candidates: T[],
  {
    tier,
    weakTags,
    attemptedIds,
    rng = Math.random,
  }: { tier: Tier; weakTags: string[]; attemptedIds: Set<string>; rng?: () => number },
): { question: T; servedTier: Tier } | null {
  const unseen = candidates.filter((q) => !attemptedIds.has(q.id));
  const weak = new Set(weakTags);

  for (const t of tierSearchOrder(tier)) {
    const pool = unseen.filter((q) => q.tier === t);
    if (pool.length === 0) continue;
    const preferred = pool.filter((q) => weak.has(q.concept_tag));
    const from = preferred.length > 0 ? preferred : pool;
    const question = from[Math.floor(rng() * from.length)] ?? from[0]!;
    return { question, servedTier: t };
  }
  return null;
}
