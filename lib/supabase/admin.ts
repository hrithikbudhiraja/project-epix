import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv, publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Service-role client: BYPASSES RLS. Use only in trusted server code
 * (grading, progress updates, batch scripts). Never pass results that include
 * `correct_answer` or solutions to the client before an attempt.
 */
export function createAdminClient() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    getServerEnv().SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
