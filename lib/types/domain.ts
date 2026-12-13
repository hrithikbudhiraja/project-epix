import { z } from "zod";

/** Shared domain schemas. Later AI functions reuse these for structured outputs. */

export const RoleSchema = z.enum(["student", "tutor"]);
export type Role = z.infer<typeof RoleSchema>;

export const ProgressStatusSchema = z.enum(["not_started", "in_progress", "mastered"]);
export type ProgressStatus = z.infer<typeof ProgressStatusSchema>;

/** 1 = Foundation, 2 = Standard, 3 = Mastery (CLAUDE.md §3). */
export const TierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type Tier = z.infer<typeof TierSchema>;

export const TIER_LABELS: Record<Tier, string> = {
  1: "Foundation",
  2: "Standard",
  3: "Mastery",
};

/** Shape of `questions.options_json` for MCQs; null for numeric/short-answer questions. */
export const QuestionOptionSchema = z.object({
  key: z.string().min(1), // "A" | "B" | ...
  text_latex: z.string().min(1),
});
export const QuestionOptionsSchema = z.array(QuestionOptionSchema).min(2).nullable();
export type QuestionOption = z.infer<typeof QuestionOptionSchema>;

/*
 * Content conventions for `questions`:
 * - `prompt_latex`: plain text with inline math in `$...$` (display math in `$$...$$`).
 * - `correct_answer`: the option `key` for MCQs (e.g. "B"); otherwise a canonical
 *   short answer, comma-separated for multiple values (e.g. "17, 18").
 */

/** One narrated beat of a worked solution: on-screen LaTeX + voiceover text. */
export const StoryboardStepSchema = z.object({
  /** What is written on screen at this step (pure LaTeX, no `$` delimiters). */
  latex: z.string().min(1),
  /** Voiceover script for Sarvam TTS (Indian English). Plain text, no LaTeX. */
  narration: z.string().min(1),
  /** Optional sub-expression of `latex` to visually emphasise. */
  highlight: z.string().optional(),
  /** Suggested on-screen time; the video pipeline may stretch it to fit audio. */
  duration_s: z.number().positive().max(30),
});

/** Shape of `questions.solution_storyboard_json`, consumed by scripts/generate-videos.ts. */
export const SolutionStoryboardSchema = z.object({
  version: z.literal(1),
  method: z.string().min(1),
  steps: z.array(StoryboardStepSchema).min(2),
  final_answer_latex: z.string().min(1),
  /** Mistakes the evaluator can diagnose for this question (`attempt_logs.mistake_tag`). */
  common_mistakes: z
    .array(z.object({ mistake_tag: z.string().regex(/^[a-z0-9_]+$/), description: z.string().min(1) }))
    .default([]),
});
export type SolutionStoryboard = z.infer<typeof SolutionStoryboardSchema>;
