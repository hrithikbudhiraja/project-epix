"use client";

import { useState } from "react";
import { MathRenderer } from "@/components/math-renderer";
import { ListenButton } from "@/components/student/listen-button";
import { requestHint, type HintReply } from "@/components/student/tutor-api";
import { Button } from "@/components/ui/button";

/** Socratic hints after a wrong answer. Each hint is guaranteed (server-side) not to reveal the answer. */
export function HintPanel({ sessionId, questionId }: { sessionId: string; questionId: string }) {
  const [hints, setHints] = useState<HintReply[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function getHint() {
    setLoading(true);
    setError(null);
    const r = await requestHint({ sessionId, questionId });
    setLoading(false);
    if (r.ok) setHints((h) => [...h, r.data]);
    else setError(r.message);
  }

  return (
    <div className="space-y-2">
      {hints.map((h, i) => (
        <div key={i} className="rounded-lg border border-sky-500/60 bg-sky-50 p-3 text-sm dark:bg-sky-950/30">
          <p className="mb-1 text-xs font-semibold text-sky-700 dark:text-sky-300">💡 Hint {i + 1}</p>
          <MathRenderer content={h.hint_latex} />
          <ListenButton text={h.spoken_text} />
        </div>
      ))}
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      <Button size="sm" variant="outline" onClick={getHint} disabled={loading}>
        {loading ? "Thinking…" : hints.length === 0 ? "💡 Get a Hint" : "💡 Another hint"}
      </Button>
    </div>
  );
}
