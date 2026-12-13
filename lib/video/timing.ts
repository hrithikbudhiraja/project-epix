export const VIDEO_FPS = 30;
export const SILENT_STEP_SEC = 4;
const AUDIO_PAD_SEC = 0.5; // breathing room after the narration ends
const MIN_STEP_SEC = 2.5; // long enough to read even a very short caption

/**
 * Frames a step stays on screen: its narration length plus a short pad,
 * or a fixed ~4 s when the step has no audio.
 */
export function stepDurationInFrames(audioDurationSec: number | null, fps = VIDEO_FPS): number {
  if (audioDurationSec === null || !Number.isFinite(audioDurationSec) || audioDurationSec <= 0) {
    return Math.round(SILENT_STEP_SEC * fps);
  }
  return Math.ceil(Math.max(audioDurationSec + AUDIO_PAD_SEC, MIN_STEP_SEC) * fps);
}
