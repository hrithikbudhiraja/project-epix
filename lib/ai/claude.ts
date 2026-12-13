import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { ApiError } from "@/lib/api/handler";
import { getOptionalServerKey } from "@/lib/env";

export const CLAUDE_MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;

/** Shared client, or null when ANTHROPIC_API_KEY is not configured. */
export function getClaude(): Anthropic | null {
  const apiKey = getOptionalServerKey("ANTHROPIC_API_KEY");
  if (!apiKey) return null;
  client ??= new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1 });
  return client;
}

/**
 * One structured-output call: Claude's reply is validated against `schema`.
 * - Server-side `fallbacks: "default"` lets a refusal be retried on a fallback model.
 * - Maps every failure to an ApiError the routes can return as JSON.
 */
export async function parseStructured<S extends z.ZodType>(
  schema: S,
  { system, user, effort }: { system: string; user: string; effort: "low" | "medium" | "high" },
): Promise<z.infer<S>> {
  const claude = getClaude();
  if (!claude) {
    throw new ApiError(503, "ai_unavailable", "The AI tutor is not configured yet (ANTHROPIC_API_KEY is missing).");
  }

  try {
    const response = await claude.beta.messages.parse({
      model: CLAUDE_MODEL,
      max_tokens: 16000,
      system,
      messages: [{ role: "user", content: user }],
      output_config: { effort, format: betaZodOutputFormat(schema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    if (response.stop_reason === "refusal") {
      throw new ApiError(502, "ai_refused", "The tutor couldn't answer that. Try rephrasing your question.");
    }
    if (response.stop_reason === "max_tokens" || response.parsed_output == null) {
      throw new ApiError(502, "ai_failed", "The tutor's reply was incomplete. Please try again.", `stop_reason=${response.stop_reason}`);
    }
    return response.parsed_output as z.infer<S>;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      throw new ApiError(503, "ai_unavailable", "The AI tutor is not available right now.", `auth: ${err.message}`);
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new ApiError(503, "ai_busy", "The tutor is busy. Please try again in a moment.", err.message);
    }
    if (err instanceof Anthropic.APIConnectionTimeoutError || err instanceof Anthropic.APIConnectionError) {
      throw new ApiError(504, "ai_timeout", "The tutor took too long to reply. Please try again.", err.message);
    }
    if (err instanceof Anthropic.APIError) {
      throw new ApiError(502, "ai_failed", "The tutor ran into a problem. Please try again.", `${err.status}: ${err.message}`);
    }
    throw new ApiError(502, "ai_failed", "The tutor ran into a problem. Please try again.", String(err));
  }
}
