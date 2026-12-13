"use client";

import { useState } from "react";
import { MathBlock } from "@/components/math-renderer";
import { Button } from "@/components/ui/button";
import type { SolutionStoryboard } from "@/lib/types/domain";

/** Reveals a worked solution one step at a time (KaTeX equation + narration). */
export function SolutionSteps({ steps }: { steps: SolutionStoryboard }) {
  const [shown, setShown] = useState(1);
  const allShown = shown >= steps.length;

  return (
    <section aria-label="Step-by-step solution" className="space-y-3">
      <ol className="space-y-3">
        {steps.slice(0, shown).map((step) => (
          <li key={step.step_number} className="rounded-lg border bg-muted/30 p-3">
            <p className="text-muted-foreground mb-1 text-xs font-medium">Step {step.step_number}</p>
            <MathBlock tex={step.equation_latex} />
            <p className="text-sm">{step.spoken_text}</p>
          </li>
        ))}
      </ol>
      {!allShown && (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setShown((n) => n + 1)}>
            Next step ({shown + 1}/{steps.length})
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShown(steps.length)}>
            Show all
          </Button>
        </div>
      )}
    </section>
  );
}
