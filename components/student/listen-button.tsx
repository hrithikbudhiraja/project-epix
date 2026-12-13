"use client";

import { Button } from "@/components/ui/button";
import { useListen } from "@/lib/tts/client";

/** Reads `text` aloud with Sarvam TTS; degrades to a disabled "voice unavailable" state. */
export function ListenButton({ text }: { text: string }) {
  const { state, play, stop } = useListen();

  if (state === "unavailable") {
    return (
      <Button size="sm" variant="ghost" disabled title="Voiceover is not configured">
        🔇 Voice unavailable
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => (state === "playing" ? stop() : void play(text))}
      disabled={state === "loading"}
      aria-live="polite"
    >
      {state === "loading" ? "Loading voice…" : state === "playing" ? "■ Stop" : state === "error" ? "🔊 Retry listen" : "🔊 Listen"}
    </Button>
  );
}
