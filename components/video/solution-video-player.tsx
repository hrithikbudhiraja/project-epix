"use client";

import { Player } from "@remotion/player";
import { useMemo, useState } from "react";
import { SolutionSteps } from "@/components/student/solution-steps";
import { Button } from "@/components/ui/button";
import { fetchTts } from "@/lib/tts/client";
import type { SolutionStoryboard } from "@/lib/types/domain";
import { stepDurationInFrames, VIDEO_FPS } from "@/lib/video/timing";
import { COMPOSITION, MathSolutionComposition, type VideoStep } from "./math-solution-composition";

type PlayerState =
  | { phase: "idle" }
  | { phase: "preparing"; done: number }
  | { phase: "ready"; steps: VideoStep[]; voice: "on" | "unavailable" | "partial" };

/**
 * Narrated chalkboard video for a storyboard, played in the browser with
 * @remotion/player. Narration comes from /api/tts; without it the video plays
 * silently (~4 s per step). A toggle switches to the plain text steps.
 */
export function SolutionVideoPlayer({ steps, title = "Video solution" }: { steps: SolutionStoryboard; title?: string }) {
  const [view, setView] = useState<"video" | "text">("video");
  const [state, setState] = useState<PlayerState>({ phase: "idle" });

  async function prepare() {
    setState({ phase: "preparing", done: 0 });
    let done = 0;
    const outcomes = await Promise.all(
      steps.map((s) =>
        fetchTts(s.spoken_text).then((o) => {
          done += 1;
          setState({ phase: "preparing", done });
          return o;
        }),
      ),
    );
    const videoSteps: VideoStep[] = steps.map((s, i) => {
      const o = outcomes[i]!;
      return {
        ...s,
        audioSrc: o.ok ? o.clip.audio : null,
        durationInFrames: stepDurationInFrames(o.ok ? o.clip.durationSec : null),
      };
    });
    const voiced = outcomes.filter((o) => o.ok).length;
    setState({
      phase: "ready",
      steps: videoSteps,
      voice: voiced === steps.length ? "on" : voiced === 0 ? "unavailable" : "partial",
    });
  }

  const totalFrames = useMemo(
    () => (state.phase === "ready" ? state.steps.reduce((n, s) => n + s.durationInFrames, 0) : 1),
    [state],
  );

  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <div role="group" aria-label="Solution view" className="bg-muted inline-flex rounded-lg p-0.5">
          {(["video", "text"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1 text-xs font-medium ${view === v ? "bg-background shadow-sm" : "text-muted-foreground"}`}
            >
              {v === "video" ? "Video" : "Text"}
            </button>
          ))}
        </div>
      </div>

      {view === "text" ? (
        <SolutionSteps steps={steps} />
      ) : state.phase === "ready" ? (
        <div className="space-y-2">
          <div className="overflow-hidden rounded-xl border">
            <Player
              component={MathSolutionComposition}
              inputProps={{ steps: state.steps }}
              durationInFrames={totalFrames}
              fps={VIDEO_FPS}
              compositionWidth={COMPOSITION.width}
              compositionHeight={COMPOSITION.height}
              controls
              autoPlay
              clickToPlay
              acknowledgeRemotionLicense
              style={{ width: "100%", aspectRatio: `${COMPOSITION.width} / ${COMPOSITION.height}` }}
            />
          </div>
          {state.voice !== "on" && (
            <p className="text-muted-foreground text-xs">
              {state.voice === "unavailable"
                ? "Voiceover unavailable, so the video plays silently with captions."
                : "Some steps have no voiceover; those play silently with captions."}
            </p>
          )}
        </div>
      ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl border bg-[#1f2a24] text-[#f4f1e8]">
          {state.phase === "preparing" ? (
            <p className="text-sm" role="status">
              Preparing voiceover… {state.done}/{steps.length}
            </p>
          ) : (
            <>
              <p className="text-sm opacity-80">{steps.length}-step narrated walkthrough</p>
              <Button onClick={prepare} variant="secondary">▶ Play narrated solution</Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
