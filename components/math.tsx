import "katex/dist/katex.min.css";
import katex from "katex";

/**
 * Single entry point for KaTeX rendering across the app.
 * Uses `katex` directly (not react-katex) so the rendered HTML and the CSS
 * always come from the same KaTeX version. Works in server and client components.
 */
function render(math: string, displayMode: boolean) {
  return katex.renderToString(math, {
    displayMode,
    throwOnError: false, // show the bad LaTeX in red instead of crashing the page
    output: "htmlAndMathml", // MathML keeps it accessible to screen readers
  });
}

export function InlineMath({ math }: { math: string }) {
  return <span dangerouslySetInnerHTML={{ __html: render(math, false) }} />;
}

export function BlockMath({ math }: { math: string }) {
  return <div dangerouslySetInnerHTML={{ __html: render(math, true) }} />;
}
