"use client";

import { useCallback, useEffect, useState } from "react";
import { MathBlock, MathRenderer } from "@/components/math-renderer";
import { HintPanel } from "@/components/student/hint-panel";
import { SolutionVideoPlayer } from "@/components/video/solution-video-player";
import { TierBadge } from "@/components/student/progress-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { NextQuestionResult, ProgressSnapshot, SafeQuestion, SubmitResult } from "@/lib/practice/types";
import { cn } from "@/lib/utils";

type State =
  | { phase: "loading" }
  | { phase: "error"; message: string }
  | { phase: "done"; progress: ProgressSnapshot }
  | { phase: "answering"; question: SafeQuestion; progress: ProgressSnapshot; servedTier: number | null; selected: string | null; submitting: boolean }
  | { phase: "feedback"; question: SafeQuestion; result: SubmitResult; revealed: boolean };

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error?.message ?? `Request failed (${res.status})`);
  return json as T;
}

function Streak({ progress }: { progress: ProgressSnapshot }) {
  if (progress.consecutive_correct > 0)
    return <span className="text-sm text-emerald-600">✓ {progress.consecutive_correct} correct in a row</span>;
  if (progress.consecutive_wrong > 0)
    return <span className="text-sm text-amber-600">✗ {progress.consecutive_wrong} wrong in a row</span>;
  return <span className="text-muted-foreground text-sm">No streak yet</span>;
}

export type PracticeCardProps = {
  sessionId: string;
  onReview: () => void;
  /** Reports the question on screen (null when none) so the doubt drawer can attach it. */
  onQuestionChange?: (q: { id: string; answered: boolean } | null) => void;
};

export function PracticeCard({ sessionId, onReview, onQuestionChange }: PracticeCardProps) {
  const [state, setState] = useState<State>({ phase: "loading" });

  const currentId = state.phase === "answering" || state.phase === "feedback" ? state.question.id : null;
  const answered = state.phase === "feedback";
  useEffect(() => {
    onQuestionChange?.(currentId ? { id: currentId, answered } : null);
  }, [currentId, answered, onQuestionChange]);

  const loadNext = useCallback(async () => {
    setState({ phase: "loading" });
    try {
      const r = await post<NextQuestionResult>("/api/practice/next", { sessionId });
      setState(
        r.question
          ? { phase: "answering", question: r.question, progress: r.progress, servedTier: r.servedTier, selected: null, submitting: false }
          : { phase: "done", progress: r.progress },
      );
    } catch (e) {
      setState({ phase: "error", message: e instanceof Error ? e.message : "Could not load a question." });
    }
  }, [sessionId]);

  useEffect(() => {
    // Initial fetch on mount; the state update happens after the await resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNext();
  }, [loadNext]);

  async function submit() {
    if (state.phase !== "answering" || !state.selected) return;
    const { question, selected } = state;
    setState({ ...state, submitting: true });
    try {
      const result = await post<SubmitResult>("/api/practice/submit", { sessionId, questionId: question.id, answer: selected });
      setState({ phase: "feedback", question, result, revealed: false });
    } catch (e) {
      setState({ phase: "error", message: e instanceof Error ? e.message : "Could not submit your answer." });
    }
  }

  if (state.phase === "loading") {
    return <Card><CardContent className="text-muted-foreground py-10 text-center text-sm">Loading question…</CardContent></Card>;
  }

  if (state.phase === "error") {
    return (
      <Card>
        <CardContent className="space-y-3 py-8 text-center">
          <p role="alert" className="text-destructive text-sm">{state.message}</p>
          <Button variant="outline" size="sm" onClick={loadNext}>Try again</Button>
        </CardContent>
      </Card>
    );
  }

  if (state.phase === "done") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Session complete 🎉</CardTitle>
          <CardDescription>You have attempted every question in this session.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <TierBadge tier={state.progress.current_tier} />
          <span className="text-sm">
            Status: <strong>{state.progress.status === "mastered" ? "Mastered" : "In progress"}</strong>
          </span>
        </CardContent>
      </Card>
    );
  }

  const question = state.question;
  const progress = state.phase === "answering" ? state.progress : state.result.progress;
  const result = state.phase === "feedback" ? state.result : null;
  // After a wrong answer the key stays hidden until the student asks for the solution,
  // so hints remain meaningful.
  const revealed = state.phase === "feedback" && (state.revealed || state.result.isCorrect);
  const showSolution = state.phase === "feedback" && state.revealed;

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TierBadge tier={progress.current_tier} />
          <Streak progress={progress} />
        </div>
        {state.phase === "answering" && state.servedTier !== null && state.servedTier !== progress.current_tier && (
          <CardDescription>
            No Tier {progress.current_tier} questions left, so this one is from Tier {state.servedTier}.
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <MathRenderer content={question.prompt_latex} className="text-base font-medium" />

        <fieldset className="grid gap-2" disabled={state.phase !== "answering" || state.submitting}>
          <legend className="sr-only">Choose an answer</legend>
          {question.options.map((opt) => {
            const selected = state.phase === "answering" ? state.selected === opt.key : result?.selectedAnswer === opt.key;
            const isRight = revealed && result?.correctAnswer === opt.key;
            const isWrongPick = result && selected && !result.isCorrect;
            return (
              <label
                key={opt.key}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors",
                  state.phase === "answering" && "hover:bg-muted/50",
                  state.phase === "answering" && selected && "border-primary bg-muted/50",
                  isRight && "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
                  isWrongPick && "border-red-600 bg-red-50 dark:bg-red-950/40",
                  state.phase !== "answering" && "cursor-default",
                )}
              >
                <input
                  type="radio"
                  name="answer"
                  value={opt.key}
                  checked={selected}
                  onChange={() => state.phase === "answering" && setState({ ...state, selected: opt.key })}
                  className="sr-only"
                />
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold">
                  {opt.key}
                </span>
                <MathBlock tex={opt.text_latex} inline />
                {isRight && result && <span className="ml-auto text-sm font-medium text-emerald-700">Correct answer</span>}
                {isWrongPick && <span className="ml-auto text-sm font-medium text-red-700">Your answer</span>}
              </label>
            );
          })}
        </fieldset>

        {result && (
          <div className="space-y-4">
            <div
              role="status"
              className={cn(
                "rounded-lg border p-3 text-sm",
                result.isCorrect ? "border-emerald-600 text-emerald-800 dark:text-emerald-300" : "border-red-600 text-red-800 dark:text-red-300",
              )}
            >
              <p className="font-semibold">{result.isCorrect ? "✓ Correct" : "✗ Incorrect"}</p>
              <p>{result.feedback}</p>
              {result.tierChange === "up" && (
                <p className="mt-1 font-medium">Tier up! You are now on Tier {result.progress.current_tier}.</p>
              )}
              {result.tierChange === "down" && (
                <p className="mt-1 font-medium">Moving back to Tier {result.progress.current_tier} to strengthen the basics.</p>
              )}
              {result.progress.status === "mastered" && result.isCorrect && result.progress.current_tier === 3 && (
                <p className="mt-1 font-medium">You have mastered this session!</p>
              )}
            </div>

            {result.reviewRecommended && (
              <div className="rounded-lg border border-amber-500 p-3 text-sm">
                Two in a row didn&apos;t go your way. A quick concept review will help.{" "}
                <Button variant="link" size="sm" className="h-auto p-0" onClick={onReview}>
                  Review the concept →
                </Button>
              </div>
            )}

            {!result.isCorrect && !showSolution && (
              <HintPanel key={question.id} sessionId={sessionId} questionId={question.id} />
            )}

            {showSolution ? (
              <SolutionVideoPlayer key={question.id} steps={result.solution_storyboard_json} />
            ) : (
              <Button
                variant={result.isCorrect ? "outline" : "secondary"}
                size="sm"
                onClick={() => state.phase === "feedback" && setState({ ...state, revealed: true })}
              >
                🎬 Watch Video Solution
              </Button>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="justify-end">
        {state.phase === "answering" ? (
          <Button onClick={submit} disabled={!state.selected || state.submitting}>
            {state.submitting ? "Checking…" : "Submit answer"}
          </Button>
        ) : (
          <Button onClick={loadNext}>Next question →</Button>
        )}
      </CardFooter>
    </Card>
  );
}
