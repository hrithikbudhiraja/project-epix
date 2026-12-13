/**
 * Duration of a RIFF/WAVE file in seconds, read from its header:
 * data-chunk size ÷ byte rate (from the `fmt ` chunk). Walks chunks rather than
 * assuming a fixed 44-byte header, because encoders may add LIST/fact chunks.
 * Returns null for anything that isn't a parseable WAV.
 */
export function wavDurationSec(bytes: Uint8Array): number | null {
  if (bytes.length < 12) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;

  let byteRate: number | null = null;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const id = tag(offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;

    if (id === "fmt " && body + 12 <= bytes.length) {
      byteRate = view.getUint32(body + 8, true); // sampleRate * channels * bitsPerSample/8
    } else if (id === "data") {
      if (!byteRate) return null;
      // Streaming encoders sometimes write 0 / 0xFFFFFFFF; fall back to the bytes present.
      const available = bytes.length - body;
      const dataSize = size === 0 || size === 0xffffffff || size > available ? available : size;
      return dataSize / byteRate;
    }
    offset = body + size + (size % 2); // chunks are word-aligned
  }
  return null;
}

/** Concatenates base64 WAV clips' durations (Sarvam may split long text into several clips). */
export function totalWavDurationSec(base64Clips: string[]): number | null {
  let total = 0;
  for (const clip of base64Clips) {
    const d = wavDurationSec(Uint8Array.from(Buffer.from(clip, "base64")));
    if (d === null) return null;
    total += d;
  }
  return total;
}

/** Returns the `fmt ` chunk body and the `data` chunk payload of a WAV, or null. */
function splitWav(bytes: Uint8Array): { fmt: Uint8Array; data: Uint8Array } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o: number) => String.fromCharCode(...bytes.subarray(o, o + 4));
  if (bytes.length < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;
  let fmt: Uint8Array | null = null;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (tag(offset) === "fmt ") fmt = bytes.subarray(body, body + size);
    else if (tag(offset) === "data" && fmt) {
      const end = size === 0 || size === 0xffffffff ? bytes.length : Math.min(bytes.length, body + size);
      return { fmt, data: bytes.subarray(body, end) };
    }
    offset = body + size + (size % 2);
  }
  return null;
}

/**
 * Joins several WAV clips (same format) into one playable WAV by concatenating
 * their PCM data under a single header. Returns null if any clip is unparseable
 * or the formats differ.
 */
export function mergeWavClips(clips: Uint8Array[]): Uint8Array | null {
  if (clips.length === 0) return null;
  if (clips.length === 1) return clips[0]!;
  const parts = clips.map(splitWav);
  if (parts.some((p) => p === null)) return null;
  const [first, ...rest] = parts as { fmt: Uint8Array; data: Uint8Array }[];
  const sameFormat = rest.every((p) => Buffer.from(p.fmt).equals(Buffer.from(first!.fmt)));
  if (!sameFormat) return null;

  const dataSize = parts.reduce((n, p) => n + p!.data.length, 0);
  const fmtSize = first!.fmt.length;
  const out = new Uint8Array(12 + 8 + fmtSize + 8 + dataSize);
  const v = new DataView(out.buffer);
  const w = (o: number, s: string) => [...s].forEach((c, i) => (out[o + i] = c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, out.length - 8, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, fmtSize, true);
  out.set(first!.fmt, 20);
  const dataHeader = 20 + fmtSize;
  w(dataHeader, "data");
  v.setUint32(dataHeader + 4, dataSize, true);
  let o = dataHeader + 8;
  for (const p of parts) {
    out.set(p!.data, o);
    o += p!.data.length;
  }
  return out;
}
