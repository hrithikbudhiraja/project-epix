import { z } from "zod";
import { explain } from "@/lib/ai/explainer";
import { handleJson } from "@/lib/api/handler";
import { OptionKeySchema } from "@/lib/types/domain";

const BodySchema = z
  .object({
    sessionId: z.uuid(),
    questionId: z.uuid().optional(),
    studentAnswer: OptionKeySchema.optional(),
    doubtText: z.string().trim().max(1000).optional(),
    mode: z.enum(["hint", "doubt"]),
  })
  .refine((b) => b.mode === "hint" ? Boolean(b.questionId) : Boolean(b.doubtText), {
    message: "hint mode needs questionId; doubt mode needs doubtText",
  });

/**
 * POST /api/doubt: Socratic explainer.
 * hint  -> { mode, hint_latex, spoken_text }                        (after a wrong answer; never reveals it)
 * doubt -> { mode, reply_latex, spoken_text, storyboard_steps? }    (live follow-up question)
 * 503 ai_unavailable when ANTHROPIC_API_KEY is unset.
 */
export async function POST(request: Request) {
  return handleJson(request, BodySchema, (studentId, body) => explain({ studentId, ...body }));
}
