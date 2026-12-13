"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type TtsClip = { audio: string; durationSec: number | null };
export type TtsOutcome = { ok: true; clip: TtsClip } | { ok: false; reason: "unavailable" | "failed" };

/** Session-wide cache: each distinct text is synthesised at most once per page load. */
const cache = new Map<string, Promise<TtsOutcome>>();

/** Fetches narration for `text`. Never throws: missing keys or errors become `{ ok: false }`. */
export function fetchTts(text: string, language_code: "en-IN" | "hi-IN" = "en-IN"): Promise<TtsOutcome> {
  const key = `${language_code}|${text}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const pending = (async (): Promise<TtsOutcome> => {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language_code }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && typeof json?.audio === "string") {
        return { ok: true, clip: { audio: json.audio, durationSec: json.durationSec ?? null } };
      }
      return { ok: false, reason: json?.error?.code === "tts_unavailable" ? "unavailable" : "failed" };
    } catch {
      return { ok: false, reason: "failed" };
    }
  })();

  cache.set(key, pending);
  // Don't keep failures cached: a retry later (e.g. after the key is added) should work.
  void pending.then((r) => {
    if (!r.ok) cache.delete(key);
  });
  return pending;
}

export type ListenState = "idle" | "loading" | "playing" | "unavailable" | "error";

/** "Listen" button logic: synthesise once, play/stop, and report a friendly state. */
export function useListen() {
  const [state, setState] = useState<ListenState>("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setState((s) => (s === "playing" || s === "loading" ? "idle" : s));
  }, []);

  const play = useCallback(
    async (text: string) => {
      stop();
      setState("loading");
      const outcome = await fetchTts(text);
      if (!outcome.ok) {
        setState(outcome.reason === "unavailable" ? "unavailable" : "error");
        return;
      }
      const audio = new Audio(outcome.clip.audio);
      audioRef.current = audio;
      audio.onended = () => setState("idle");
      audio.onerror = () => setState("error");
      try {
        await audio.play();
        setState("playing");
      } catch {
        setState("error");
      }
    },
    [stop],
  );

  useEffect(() => () => audioRef.current?.pause(), []);

  return { state, play, stop };
}
