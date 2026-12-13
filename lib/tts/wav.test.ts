import { describe, expect, it } from "vitest";
import { mergeWavClips, totalWavDurationSec, wavDurationSec } from "./wav";

/** Builds a PCM WAV: `seconds` of silence, optionally with an extra chunk before `data`. */
function makeWav({ seconds, sampleRate = 22050, channels = 1, bits = 16, extraChunk = false, dataSizeOverride }: {
  seconds: number; sampleRate?: number; channels?: number; bits?: number; extraChunk?: boolean; dataSizeOverride?: number;
}): Uint8Array {
  const byteRate = (sampleRate * channels * bits) / 8;
  const dataSize = Math.round(seconds * byteRate);
  const extra = extraChunk ? 8 + 4 : 0;
  const buf = new ArrayBuffer(44 + extra + dataSize);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + extra + dataSize, true); w(8, "WAVE");
  w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, byteRate, true); v.setUint16(32, (channels * bits) / 8, true); v.setUint16(34, bits, true);
  let o = 36;
  if (extraChunk) { w(o, "LIST"); v.setUint32(o + 4, 4, true); w(o + 8, "INFO"); o += 12; }
  w(o, "data"); v.setUint32(o + 4, dataSizeOverride ?? dataSize, true);
  return new Uint8Array(buf);
}

describe("wavDurationSec", () => {
  it("reads duration from the header", () => {
    expect(wavDurationSec(makeWav({ seconds: 2.5 }))).toBeCloseTo(2.5, 3);
    expect(wavDurationSec(makeWav({ seconds: 1, sampleRate: 48000, channels: 2 }))).toBeCloseTo(1, 3);
  });

  it("skips extra chunks before data", () => {
    expect(wavDurationSec(makeWav({ seconds: 3, extraChunk: true }))).toBeCloseTo(3, 3);
  });

  it("handles streaming-style placeholder data sizes", () => {
    expect(wavDurationSec(makeWav({ seconds: 1.5, dataSizeOverride: 0xffffffff }))).toBeCloseTo(1.5, 3);
  });

  it("rejects non-WAV input", () => {
    expect(wavDurationSec(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(wavDurationSec(new TextEncoder().encode("ID3 not a wav file at all"))).toBeNull();
  });

  it("merges clips into one playable WAV with the combined duration", () => {
    const merged = mergeWavClips([makeWav({ seconds: 1 }), makeWav({ seconds: 1.5, extraChunk: true })]);
    expect(merged).not.toBeNull();
    expect(wavDurationSec(merged!)).toBeCloseTo(2.5, 3);
    const single = makeWav({ seconds: 2 });
    expect(mergeWavClips([single])).toBe(single);
    expect(mergeWavClips([makeWav({ seconds: 1 }), makeWav({ seconds: 1, sampleRate: 48000 })])).toBeNull();
    expect(mergeWavClips([])).toBeNull();
  });

  it("sums multiple base64 clips", () => {
    const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64");
    expect(totalWavDurationSec([b64(makeWav({ seconds: 1 })), b64(makeWav({ seconds: 2 }))])).toBeCloseTo(3, 3);
    expect(totalWavDurationSec(["bm90IGEgd2F2"])).toBeNull();
  });
});
