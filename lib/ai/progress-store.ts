import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { TierSchema } from "@/lib/types/domain";
import type { ProgressState } from "@/lib/practice/progression";
import { PracticeError } from "@/lib/practice/types";

type Admin = ReturnType<typeof createAdminClient>;
export type StoredProgress = ProgressState & { updated_at: string };

const COLUMNS = "current_tier, consecutive_correct, consecutive_wrong, weak_concept_tags, status, updated_at";

/** Loads the student's progress row for a session, creating it with defaults if missing. */
export async function getOrCreateProgress(
  db: Admin,
  studentId: string,
  sessionId: string,
): Promise<StoredProgress> {
  const { error: upsertError } = await db
    .from("student_progress")
    .upsert({ student_id: studentId, session_id: sessionId }, { onConflict: "student_id,session_id", ignoreDuplicates: true });
  if (upsertError) throw new PracticeError("server_error", `progress upsert failed: ${upsertError.message}`);

  const { data, error } = await db
    .from("student_progress")
    .select(COLUMNS)
    .eq("student_id", studentId)
    .eq("session_id", sessionId)
    .single();
  if (error) throw new PracticeError("server_error", `progress load failed: ${error.message}`);

  return { ...data, current_tier: TierSchema.parse(data.current_tier) };
}

/**
 * Writes progress only if nobody else updated the row since `expectedUpdatedAt`
 * (optimistic concurrency). Returns false on a lost race.
 */
export async function saveProgress(
  db: Admin,
  studentId: string,
  sessionId: string,
  expectedUpdatedAt: string,
  next: ProgressState,
): Promise<StoredProgress | null> {
  const { data, error } = await db
    .from("student_progress")
    .update(next)
    .eq("student_id", studentId)
    .eq("session_id", sessionId)
    .eq("updated_at", expectedUpdatedAt)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw new PracticeError("server_error", `progress update failed: ${error.message}`);
  return data ? { ...data, current_tier: TierSchema.parse(data.current_tier) } : null;
}

export function toSnapshot(stored: StoredProgress): ProgressState {
  const { current_tier, consecutive_correct, consecutive_wrong, weak_concept_tags, status } = stored;
  return { current_tier, consecutive_correct, consecutive_wrong, weak_concept_tags, status };
}
