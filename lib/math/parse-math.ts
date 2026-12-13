/**
 * Splits prose containing LaTeX into text / inline-math / block-math segments.
 *
 * Rules:
 * - `$$ ... $$` is block math, `$ ... $` is inline math.
 * - `\$` is a literal dollar sign.
 * - An unclosed or empty delimiter is kept as literal text (never throws).
 */
export type MathSegment =
  | { type: "text"; value: string }
  | { type: "inline"; value: string }
  | { type: "block"; value: string };

/** Index of the next unescaped occurrence of `delim` at or after `from`, or -1. */
function findClosing(src: string, delim: string, from: number): number {
  let i = src.indexOf(delim, from);
  while (i !== -1 && src[i - 1] === "\\") i = src.indexOf(delim, i + 1);
  return i;
}

export function parseMath(src: string): MathSegment[] {
  const segments: MathSegment[] = [];
  let text = "";
  const flushText = () => {
    if (text) segments.push({ type: "text", value: text });
    text = "";
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    if (ch === "\\" && src[i + 1] === "$") {
      text += "$";
      i += 2;
      continue;
    }

    if (ch === "$") {
      const isBlock = src[i + 1] === "$";
      const delim = isBlock ? "$$" : "$";
      const start = i + delim.length;
      const end = findClosing(src, delim, start);
      const body = end === -1 ? "" : src.slice(start, end);

      if (end !== -1 && body.trim() !== "") {
        flushText();
        segments.push({ type: isBlock ? "block" : "inline", value: body.trim() });
        i = end + delim.length;
        continue;
      }
      // Unclosed or empty: keep the delimiter as plain text.
      text += delim;
      i += delim.length;
      continue;
    }

    text += ch;
    i += 1;
  }

  flushText();
  return segments;
}
