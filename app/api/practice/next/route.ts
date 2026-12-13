import { z } from "zod";
import { selectNextQuestion } from "@/lib/ai/questionSelector";
import { handlePractice } from "../_shared";

const BodySchema = z.object({ sessionId: z.uuid() });

/** POST /api/practice/next: the next adaptive question plus the student's tier and streak. */
export async function POST(request: Request) {
  return handlePractice(request, BodySchema, (studentId, { sessionId }) =>
    selectNextQuestion(studentId, sessionId),
  );
}
