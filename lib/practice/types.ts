import type { QuestionOption, SolutionStoryboard, Tier } from "@/lib/types/domain";
import type { ProgressState } from "./progression";

/** A question as sent to the browser BEFORE answering: never includes the answer or solution. */
export type SafeQuestion = {
  id: string;
  tier: Tier;
  concept_tag: string;
  prompt_latex: string;
  options: QuestionOption[];
};

export type ProgressSnapshot = ProgressState;

export type NextQuestionResult = {
  question: SafeQuestion | null;
  /** Tier the question came from; differs from progress.current_tier when that tier ran out. */
  servedTier: Tier | null;
  progress: ProgressSnapshot;
  /** True when the student has attempted every question in this session. */
  exhausted: boolean;
};

export type SubmitResult = {
  isCorrect: boolean;
  correctAnswer: string;
  selectedAnswer: string;
  feedback: string;
  tierChange: "up" | "down" | null;
  reviewRecommended: boolean;
  progress: ProgressSnapshot;
  solution_storyboard_json: SolutionStoryboard;
};

/** Typed error the API layer maps to an HTTP status. */
export class PracticeError extends Error {
  constructor(
    public readonly code: "not_found" | "already_answered" | "invalid_answer" | "conflict" | "bad_content" | "server_error",
    message: string,
  ) {
    super(message);
    this.name = "PracticeError";
  }
}
