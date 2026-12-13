"use client";

import { AbsoluteFill, Html5Audio, interpolate, Series, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { MathBlock } from "@/components/math-renderer";

export type VideoStep = {
  step_number: number;
  equation_latex: string;
  spoken_text: string;
  /** Narration data URL, or null for silent playback. */
  audioSrc: string | null;
  durationInFrames: number;
};

export type MathSolutionProps = { steps: VideoStep[] };

export const COMPOSITION = { width: 1280, height: 720 } as const;

const BOARD = "#1f2a24";
const CHALK = "#f4f1e8";
const ACCENT = "#f6c453";

/** Shrinks long equations so they stay on the board. */
function equationFontSize(latex: string): number {
  if (latex.length > 90) return 34;
  if (latex.length > 60) return 42;
  return 54;
}

function StepScene({ step, previous, index, total }: { step: VideoStep; previous: VideoStep | null; index: number; total: number }) {
  const frame = useCurrentFrame(); // relative to this step's Sequence
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 200 } }); // 0 -> 1 ease-out
  const equationY = interpolate(enter, [0, 1], [28, 0]);
  const captionOpacity = interpolate(frame, [6, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const badgeScale = interpolate(spring({ frame, fps, config: { damping: 12, stiffness: 180 } }), [0, 1], [0.6, 1]);
  const progress = (index + Math.min(1, frame / Math.max(1, step.durationInFrames))) / total;

  return (
    <AbsoluteFill style={{ backgroundColor: BOARD, color: CHALK, fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
      {/* board frame */}
      <AbsoluteFill style={{ margin: 24, border: "10px solid #6b4f2e", borderRadius: 18, boxShadow: "inset 0 0 120px rgba(0,0,0,0.45)" }} />

      {/* header: step badge + progress */}
      <div style={{ position: "absolute", top: 58, left: 70, right: 70, display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            transform: `scale(${badgeScale})`,
            background: ACCENT,
            color: BOARD,
            fontWeight: 800,
            fontSize: 26,
            padding: "8px 18px",
            borderRadius: 999,
          }}
        >
          Step {step.step_number}
        </div>
        <div style={{ flex: 1, height: 6, background: "rgba(244,241,232,0.18)", borderRadius: 999, overflow: "hidden" }}>
          <div style={{ width: `${progress * 100}%`, height: "100%", background: ACCENT }} />
        </div>
        <div style={{ fontSize: 22, opacity: 0.7 }}>
          {index + 1} / {total}
        </div>
      </div>

      {/* previous line, dimmed, so the working reads as one board */}
      {previous && (
        <div style={{ position: "absolute", top: 150, left: 90, right: 90, textAlign: "center", fontSize: 30, opacity: 0.35 }}>
          <MathBlock tex={previous.equation_latex} />
        </div>
      )}

      {/* current equation */}
      <div
        style={{
          position: "absolute",
          top: previous ? 250 : 210,
          left: 90,
          right: 90,
          textAlign: "center",
          fontSize: equationFontSize(step.equation_latex),
          opacity: enter,
          transform: `translateY(${equationY}px)`,
        }}
      >
        <MathBlock tex={step.equation_latex} />
      </div>

      {/* captions */}
      <div
        style={{
          position: "absolute",
          left: 70,
          right: 70,
          bottom: 58,
          padding: "16px 24px",
          background: "rgba(0,0,0,0.45)",
          borderRadius: 14,
          fontSize: 27,
          lineHeight: 1.35,
          textAlign: "center",
          opacity: captionOpacity,
        }}
      >
        {step.spoken_text}
      </div>

      {step.audioSrc && <Html5Audio src={step.audioSrc} />}
    </AbsoluteFill>
  );
}

/** Chalkboard walkthrough: one Series.Sequence per storyboard step, timed to its narration. */
export function MathSolutionComposition({ steps }: MathSolutionProps) {
  return (
    <AbsoluteFill style={{ backgroundColor: BOARD }}>
      <Series>
        {steps.map((step, i) => (
          <Series.Sequence key={step.step_number} durationInFrames={step.durationInFrames}>
            <StepScene step={step} previous={steps[i - 1] ?? null} index={i} total={steps.length} />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
}
