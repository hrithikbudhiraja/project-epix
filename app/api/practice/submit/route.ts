import { z } from "zod";
import { evaluateAttempt } from "@/lib/ai/evaluator";
import { OptionKeySchema } from "@/lib/types/domain";
import { handlePractice } from "../_shared";

const BodySchema = z.object({
  sessionId: z.uuid(),
  questionId: z.uuid(),
  answer: OptionKeySchema,
});

/** POST /api/practice/submit: grades the answer, updates progress, returns the worked solution. */
export async function POST(request: Request) {
  return handlePractice(request, BodySchema, (studentId, { sessionId, questionId, answer }) =>
    evaluateAttempt(studentId, sessionId, questionId, answer),
  );
}
