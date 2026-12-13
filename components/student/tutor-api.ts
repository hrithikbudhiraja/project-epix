"use client";

import type { SolutionStoryboard } from "@/lib/types/domain";

export type HintReply = { mode: "hint"; hint_latex: string; spoken_text: string };
export type DoubtReply = { mode: "doubt"; reply_latex: string; spoken_text: string; storyboard_steps?: SolutionStoryboard };

export type TutorOutcome<T> = { ok: true; data: T } | { ok: false; code: string; message: string };

type Body = {
  sessionId: string;
  questionId?: string;
  studentAnswer?: string;
  doubtText?: string;
};

async function call<T>(body: Body & { mode: "hint" | "doubt" }): Promise<TutorOutcome<T>> {
  try {
    const res = await fetch("/api/doubt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (res.ok) return { ok: true, data: json as T };
    return { ok: false, code: json?.error?.code ?? "server_error", message: json?.error?.message ?? "Something went wrong." };
  } catch {
    return { ok: false, code: "network", message: "Couldn't reach the tutor. Check your connection." };
  }
}

export const requestHint = (b: Body) => call<HintReply>({ ...b, mode: "hint" });
export const askDoubt = (b: Body & { doubtText: string }) => call<DoubtReply>({ ...b, mode: "doubt" });
