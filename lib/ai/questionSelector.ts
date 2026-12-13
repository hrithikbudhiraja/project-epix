import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { QuestionOptionsSchema, SolutionStoryboardSchema, TierSchema } from "@/lib/types/domain";
import { pickNextQuestion } from "@/lib/practice/ranking";
import { PracticeError, type NextQuestionResult } from "@/lib/practice/types";
import { getOrCreateProgress, toSnapshot } from "./progress-store";

/**
 * Picks the student's next unseen question in a session (CLAUDE.md §3):
 * current tier first (nearest tier if exhausted), weak concepts first, random tie-break.
 * `studentId` must come from the verified session, never from client input.
 */
export async function selectNextQuestion(studentId: string, sessionId: string): Promise<NextQuestionResult> {
  const db = createAdminClient();

  const { data: session, error: sessionError } = await db
    .from("sessions")
    .select("id")
    .eq("id", sessionId)
    .maybeSingle();
  if (sessionError) throw new PracticeError("server_error", sessionError.message);
  if (!session) throw new PracticeError("not_found", "Session not found.");

  const progress = await getOrCreateProgress(db, studentId, sessionId);

  // The storyboard is loaded only to validate it; it is never returned from here.
  const [questionsRes, attemptsRes] = await Promise.all([
    db
      .from("questions")
      .select("id, tier, concept_tag, prompt_latex, options_json, correct_answer, solution_storyboard_json")
      .eq("session_id", sessionId)
      .eq("is_verified", true),
    db
      .from("attempt_logs")
      .select("question_id")
      .eq("student_id", studentId)
      .eq("session_id", sessionId),
  ]);
  if (questionsRes.error) throw new PracticeError("server_error", questionsRes.error.message);
  if (attemptsRes.error) throw new PracticeError("server_error", attemptsRes.error.message);

  // Only serve questions the evaluator can grade end to end; skip malformed rows
  // (bad tier/options/storyboard, or an answer key that isn't an option).
  const candidates = questionsRes.data.flatMap((q) => {
    const tier = TierSchema.safeParse(q.tier);
    const options = QuestionOptionsSchema.safeParse(q.options_json);
    const storyboard = SolutionStoryboardSchema.safeParse(q.solution_storyboard_json);
    const keyIsOption = options.success && options.data.some((o) => o.key === q.correct_answer.trim().toUpperCase());
    if (!tier.success || !options.success || !storyboard.success || !keyIsOption) {
      console.warn(`[questionSelector] skipping malformed question ${q.id}`);
      return [];
    }
    return [{ id: q.id, tier: tier.data, concept_tag: q.concept_tag, prompt_latex: q.prompt_latex, options: options.data }];
  });

  const picked = pickNextQuestion(candidates, {
    tier: progress.current_tier,
    weakTags: progress.weak_concept_tags,
    attemptedIds: new Set(attemptsRes.data.map((a) => a.question_id)),
  });

  return {
    question: picked?.question ?? null,
    servedTier: picked?.servedTier ?? null,
    progress: toSnapshot(progress),
    exhausted: picked === null,
  };
}
