import "katex/dist/katex.min.css";
import katex from "katex";
import { Fragment } from "react";
import { parseMath } from "@/lib/math/parse-math";
import { cn } from "@/lib/utils";

/** Renders LaTeX to HTML; on any failure returns null so the caller can show the raw source. */
function renderTex(tex: string, displayMode: boolean): string | null {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false, // parse errors render inline in red instead of throwing
      strict: "ignore",
      output: "htmlAndMathml", // MathML keeps formulas readable by screen readers
    });
  } catch {
    return null;
  }
}

function Tex({ tex, display }: { tex: string; display: boolean }) {
  const html = renderTex(tex, display);
  if (html === null) {
    return <code className="text-destructive">{display ? `$$${tex}$$` : `$${tex}$`}</code>;
  }
  // Always a <span> (block math gets display:block) so it is valid inside <p>.
  return (
    <span
      className={display ? "my-2 block overflow-x-auto" : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

type MathRendererProps = {
  /** Prose with inline `$...$` and block `$$...$$` LaTeX. */
  content: string;
  /** "inline" renders into a <span> (for option labels); "block" splits paragraphs on blank lines. */
  as?: "inline" | "block";
  className?: string;
};

/**
 * Renders mixed prose + LaTeX. Safe for any string: malformed math shows as
 * red source text, unclosed `$` stays literal. Works in server and client components.
 */
export function MathRenderer({ content, as = "block", className }: MathRendererProps) {
  const renderLine = (line: string) =>
    parseMath(line).map((seg, i) =>
      seg.type === "text" ? (
        <Fragment key={i}>{seg.value}</Fragment>
      ) : (
        <Tex key={i} tex={seg.value} display={seg.type === "block"} />
      ),
    );

  if (as === "inline") {
    return <span className={className}>{renderLine(content)}</span>;
  }

  const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim() !== "");
  return (
    <div className={cn("space-y-3 leading-relaxed", className)}>
      {paragraphs.map((p, i) => (
        <p key={i}>{renderLine(p)}</p>
      ))}
    </div>
  );
}

/** Pure LaTeX (no `$` delimiters), e.g. a storyboard step or an MCQ option. */
export function MathBlock({ tex, inline = false }: { tex: string; inline?: boolean }) {
  return <Tex tex={tex} display={!inline} />;
}
