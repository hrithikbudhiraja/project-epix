import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { QuestionOptionsSchema, SolutionStoryboardSchema } from "@/lib/types/domain";
import { applyAttempt } from "@/lib/practice/progression";
import { PracticeError, type SubmitResult } from "@/lib/practice/types";
import { getOrCreateProgress, saveProgress, toSnapshot } from "./progress-store";

const UNIQUE_VIOLATION = "23505";

/**
 * Grades an MCQ answer, logs the attempt and applies the 3-tier progression rule.
 * `studentId` must come from the verified session, never from client input.
 */
export async function evaluateAttempt(
  studentId: string,
  sessionId: string,
  questionId: string,
  rawAnswer: string,
): Promise<SubmitResult> {
  const db = createAdminClient();

  const { data: q, error } = await db
    .from("questions")
    .select("id, session_id, concept_tag, options_json, correct_answer, solution_storyboard_json, is_verified")
    .eq("id", questionId)
    .maybeSingle();
  if (error) throw new PracticeError("server_error", error.message);
  if (!q || !q.is_verified || q.session_id !== sessionId) {
    throw new PracticeError("not_found", "Question not found in this session.");
  }

  const parsedOptions = QuestionOptionsSchema.safeParse(q.options_json);
  const parsedStoryboard = SolutionStoryboardSchema.safeParse(q.solution_storyboard_json);
  if (!parsedOptions.success || !parsedStoryboard.success) {
    // Checked before logging the attempt, so the student is not penalised for bad content.
    throw new PracticeError("bad_content", `Question ${questionId} has malformed options or solution.`);
  }
  const options = parsedOptions.data;
  const storyboard = parsedStoryboard.data;
  const answer = rawAnswer.trim().toUpperCase();
  if (!options.some((o) => o.key === answer)) {
    throw new PracticeError("invalid_answer", "Answer must be one of the option keys.");
  }

  const isCorrect = answer === q.correct_answer.trim().toUpperCase();
  const correctOption = options.find((o) => o.key === q.correct_answer.trim().toUpperCase());
  const feedback = isCorrect
    ? "Correct! Well done."
    : `Not quite. The correct answer is option ${q.correct_answer}. Go through the solution steps below.`;

  // Logging the attempt first doubles as a lock: the unique index on
  // (student_id, question_id) rejects a second submit of the same question.
  const { error: logError } = await db.from("attempt_logs").insert({
    student_id: studentId,
    question_id: questionId,
    session_id: sessionId,
    student_answer: answer,
    is_correct: isCorrect,
    ai_feedback: feedback,
    mistake_tag: null, // AI mistake diagnosis arrives with the explainer milestone
  });
  if (logError?.code === UNIQUE_VIOLATION) {
    throw new PracticeError("already_answered", "You have already answered this question.");
  }
  if (logError) throw new PracticeError("server_error", logError.message);

  // Apply the progression rule; retry once if a concurrent update won the race.
  for (let attempt = 0; attempt < 2; attempt++) {
    const current = await getOrCreateProgress(db, studentId, sessionId);
    const outcome = applyAttempt(current, { isCorrect, conceptTag: q.concept_tag });
    const saved = await saveProgress(db, studentId, sessionId, current.updated_at, outcome.next);
    if (saved) {
      return {
        isCorrect,
        correctAnswer: correctOption?.key ?? q.correct_answer,
        selectedAnswer: answer,
        feedback,
        tierChange: outcome.tierChange,
        reviewRecommended: outcome.reviewRecommended,
        progress: toSnapshot(saved),
        solution_storyboard_json: storyboard,
      };
    }
  }
  throw new PracticeError("conflict", "Progress was updated elsewhere. Please try again.");
}
