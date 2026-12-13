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

/** Shape of `questions.options_json`: exactly 4 MCQ options with unique keys. */
export const OptionKeySchema = z.enum(["A", "B", "C", "D"]);
export const QuestionOptionSchema = z.object({
  key: OptionKeySchema,
  text_latex: z.string().min(1),
});
export const QuestionOptionsSchema = z
  .array(QuestionOptionSchema)
  .length(4)
  .refine((opts) => new Set(opts.map((o) => o.key)).size === opts.length, {
    message: "option keys must be unique",
  });
export type QuestionOption = z.infer<typeof QuestionOptionSchema>;

/*
 * Content conventions for `questions`:
 * - `prompt_latex`: plain text with inline math in `$...$` (display math in `$$...$$`).
 * - `options_json`: 4 MCQ options `[{ key: "A".."D", text_latex }]`.
 * - `correct_answer`: the option `key` of the right answer (e.g. "B").
 */

/** One narrated beat of a worked solution: on-screen LaTeX + voiceover text. */
export const StoryboardStepSchema = z.object({
  /** 1-based, consecutive. */
  step_number: z.int().positive(),
  /** What is written on screen at this step (pure LaTeX, no `$` delimiters). */
  equation_latex: z.string().min(1),
  /** Voiceover script for Sarvam TTS (Indian English). Plain text, no LaTeX. */
  spoken_text: z.string().min(1),
});
export type StoryboardStep = z.infer<typeof StoryboardStepSchema>;

/** Shape of `questions.solution_storyboard_json`, consumed by scripts/generate-videos.ts. */
export const SolutionStoryboardSchema = z
  .array(StoryboardStepSchema)
  .min(2)
  .refine((steps) => steps.every((s, i) => s.step_number === i + 1), {
    message: "step_number must run 1, 2, 3, ... in order",
  });
export type SolutionStoryboard = z.infer<typeof SolutionStoryboardSchema>;
