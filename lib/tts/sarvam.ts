import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api/handler";
import { getOptionalServerKey } from "@/lib/env";
import { mergeWavClips, wavDurationSec } from "./wav";

export const TtsLanguageSchema = z.enum(["en-IN", "hi-IN"]);
export type TtsLanguage = z.infer<typeof TtsLanguageSchema>;

export type TtsResult = { audio: string; durationSec: number | null };

const SARVAM_URL = "https://api.sarvam.ai/text-to-speech";
const MODEL = "bulbul:v4-flash";
const TIMEOUT_MS = 20_000;

const SarvamResponseSchema = z.object({ audios: z.array(z.string()).min(1) });

/** Small LRU so a repeated step/hint never pays for a second TTS call on this instance. */
const CACHE_LIMIT = 200;
const cache = new Map<string, TtsResult>();
function remember(key: string, value: TtsResult) {
  cache.delete(key);
  cache.set(key, value);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
}

/**
 * Text -> narrated WAV via Sarvam `bulbul:v4-flash`.
 * Throws ApiError 503 `tts_unavailable` when SARVAM_API_KEY is not set, so the
 * client can fall back to silent playback.
 */
export async function synthesize(text: string, language: TtsLanguage = "en-IN"): Promise<TtsResult> {
  const key = getOptionalServerKey("SARVAM_API_KEY");
  if (!key) {
    throw new ApiError(503, "tts_unavailable", "Voiceover is not configured (SARVAM_API_KEY is missing).");
  }

  const cacheKey = `${language}|${text}`;
  const hit = cache.get(cacheKey);
  if (hit) {
    remember(cacheKey, hit);
    return hit;
  }

  let res: Response;
  try {
    res = await fetch(SARVAM_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-subscription-key": key },
      body: JSON.stringify({
        text,
        language_code: language,
        model: MODEL,
        output_audio_codec: "wav",
        speech_sample_rate: 22050,
        enable_preprocessing: true, // reads numbers like "306" naturally
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new ApiError(502, "tts_failed", "Voiceover service could not be reached.", String(err));
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new ApiError(502, "tts_failed", "Voiceover service returned an error.", `Sarvam ${res.status}: ${detail.slice(0, 300)}`);
  }

  const parsed = SarvamResponseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new ApiError(502, "tts_failed", "Voiceover service returned an unexpected response.");

  const clips = parsed.data.audios.map((b64) => Uint8Array.from(Buffer.from(b64, "base64")));
  const wav = mergeWavClips(clips) ?? clips[0]!;
  const result: TtsResult = {
    audio: `data:audio/wav;base64,${Buffer.from(wav).toString("base64")}`,
    durationSec: wavDurationSec(wav),
  };
  remember(cacheKey, result);
  return result;
}
