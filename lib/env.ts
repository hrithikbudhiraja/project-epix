import { z } from "zod";

// Next.js only inlines NEXT_PUBLIC_* vars when referenced literally, so list them explicitly.
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .url()
    .refine((u) => new URL(u).pathname.replace(/\/$/, "") === "", {
      message:
        "Use the bare project URL (https://<ref>.supabase.co) without a path like /rest/v1/",
    }),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

/**
 * Optional integration keys: null when unset, so features degrade instead of
 * crashing (silent videos without Sarvam, "AI unavailable" without Anthropic).
 */
export function getOptionalServerKey(name: "ANTHROPIC_API_KEY" | "SARVAM_API_KEY"): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

/** Server-only secrets. Parsed lazily so importing this module never fails in the browser. */
export function getServerEnv() {
  return serverSchema.parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
}
