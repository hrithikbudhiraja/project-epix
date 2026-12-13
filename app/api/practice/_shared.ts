import "server-only";
import type { z } from "zod";
import { ApiError, handleJson } from "@/lib/api/handler";
import { PracticeError } from "@/lib/practice/types";

const STATUS: Record<PracticeError["code"], number> = {
  not_found: 404,
  already_answered: 409,
  conflict: 409,
  invalid_answer: 422,
  bad_content: 500,
  server_error: 500,
};

const PUBLIC_MESSAGE: Partial<Record<PracticeError["code"], string>> = {
  server_error: "Something went wrong.",
  bad_content: "This question has a content problem. Please move on to the next one.",
};

/** Practice routes: shared auth + validation, with engine errors mapped to HTTP. */
export function handlePractice<S extends z.ZodType>(
  request: Request,
  schema: S,
  run: (studentId: string, body: z.infer<S>) => Promise<unknown>,
) {
  return handleJson(request, schema, run, (err) =>
    err instanceof PracticeError
      ? new ApiError(STATUS[err.code], err.code, PUBLIC_MESSAGE[err.code] ?? err.message, err.message)
      : null,
  );
}
