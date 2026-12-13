import { z } from "zod";
import { handleJson } from "@/lib/api/handler";
import { synthesize, TtsLanguageSchema } from "@/lib/tts/sarvam";

const BodySchema = z.object({
  text: z.string().trim().min(1).max(1500),
  language_code: TtsLanguageSchema.optional(),
});

/**
 * POST /api/tts: Sarvam `bulbul:v4-flash` narration.
 * 200 { audio: data URL (WAV), durationSec }
 * 503 { error: { code: "tts_unavailable" } } when SARVAM_API_KEY is unset (client plays silently).
 */
export async function POST(request: Request) {
  return handleJson(request, BodySchema, (_userId, { text, language_code }) =>
    synthesize(text, language_code ?? "en-IN"),
  );
}
