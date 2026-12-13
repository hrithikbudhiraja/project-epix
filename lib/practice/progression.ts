import type { ProgressStatus, Tier } from "@/lib/types/domain";

/** The subset of `student_progress` the progression rule reads and writes. */
export type ProgressState = {
  current_tier: Tier;
  consecutive_correct: number;
  consecutive_wrong: number;
  weak_concept_tags: string[];
  status: ProgressStatus;
};

export type AttemptOutcome = {
  next: ProgressState;
  tierChange: "up" | "down" | null;
  /** True when the student just dropped a tier: suggest re-reading the concept. */
  reviewRecommended: boolean;
};

export const STREAK_TO_CHANGE_TIER = 2;
const MAX_WEAK_TAGS = 5;

export const INITIAL_PROGRESS: ProgressState = {
  current_tier: 1,
  consecutive_correct: 0,
  consecutive_wrong: 0,
  weak_concept_tags: [],
  status: "not_started",
};

/**
 * CLAUDE.md §3 progression rule:
 * - 2 consecutive correct -> tier up (max 3). 2 in a row at tier 3 -> mastered.
 * - 2 consecutive wrong   -> tier down (min 1), add the concept to weak tags, recommend review.
 * A correct answer on a weak concept removes it from the weak list.
 */
export function applyAttempt(
  prev: ProgressState,
  { isCorrect, conceptTag }: { isCorrect: boolean; conceptTag: string },
): AttemptOutcome {
  const status: ProgressStatus = prev.status === "mastered" ? "mastered" : "in_progress";

  if (isCorrect) {
    const streak = prev.consecutive_correct + 1;
    const weak = prev.weak_concept_tags.filter((t) => t !== conceptTag);

    if (streak >= STREAK_TO_CHANGE_TIER) {
      if (prev.current_tier < 3) {
        return {
          next: { current_tier: (prev.current_tier + 1) as Tier, consecutive_correct: 0, consecutive_wrong: 0, weak_concept_tags: weak, status },
          tierChange: "up",
          reviewRecommended: false,
        };
      }
      return {
        next: { current_tier: 3, consecutive_correct: streak, consecutive_wrong: 0, weak_concept_tags: weak, status: "mastered" },
        tierChange: null,
        reviewRecommended: false,
      };
    }

    return {
      next: { ...prev, consecutive_correct: streak, consecutive_wrong: 0, weak_concept_tags: weak, status },
      tierChange: null,
      reviewRecommended: false,
    };
  }

  const streak = prev.consecutive_wrong + 1;
  if (streak >= STREAK_TO_CHANGE_TIER) {
    const weak = [conceptTag, ...prev.weak_concept_tags.filter((t) => t !== conceptTag)].slice(0, MAX_WEAK_TAGS);
    const tier = Math.max(1, prev.current_tier - 1) as Tier;
    return {
      next: { current_tier: tier, consecutive_correct: 0, consecutive_wrong: 0, weak_concept_tags: weak, status },
      tierChange: tier < prev.current_tier ? "down" : null,
      reviewRecommended: true,
    };
  }

  return {
    next: { ...prev, consecutive_correct: 0, consecutive_wrong: streak, status },
    tierChange: null,
    reviewRecommended: false,
  };
}
