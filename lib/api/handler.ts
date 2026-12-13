import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** An error the API layer turns into a JSON response with a stable `code`. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    /** Logged server-side only; never sent to the client. */
    public readonly detail?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/**
 * Shared POST plumbing for every API route: authenticates the user from the
 * session cookie (the user id never comes from the body), validates the JSON
 * body with Zod, and maps ApiError (or anything mapped to one) to JSON.
 */
export async function handleJson<S extends z.ZodType>(
  request: Request,
  schema: S,
  run: (userId: string, body: z.infer<S>) => Promise<unknown>,
  mapError: (err: unknown) => ApiError | null = () => null,
) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return jsonError(401, "unauthenticated", "Please sign in.");

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonError(400, "invalid_json", "Request body must be JSON.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(400, "invalid_request", parsed.error.issues[0]?.message ?? "Invalid request.");
  }

  try {
    return NextResponse.json(await run(userId, parsed.data));
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : mapError(err);
    if (apiErr) {
      if (apiErr.status >= 500) console.error(`[api] ${apiErr.code}:`, apiErr.detail ?? apiErr.message);
      return jsonError(apiErr.status, apiErr.code, apiErr.message);
    }
    console.error("[api] unexpected error", err);
    return jsonError(500, "server_error", "Something went wrong.");
  }
}
