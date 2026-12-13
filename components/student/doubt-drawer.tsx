"use client";

import { useState } from "react";
import { MathRenderer } from "@/components/math-renderer";
import { ListenButton } from "@/components/student/listen-button";
import { askDoubt, type DoubtReply } from "@/components/student/tutor-api";
import { SolutionVideoPlayer } from "@/components/video/solution-video-player";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

export type CurrentQuestion = { id: string; answered: boolean } | null;

type Turn = { id: number; question: string; aboutQuestion: boolean; reply?: DoubtReply; error?: string };

/**
 * "Ask a Doubt" side drawer: free-form questions to the Socratic explainer.
 * Replies render with KaTeX, can be read aloud, and may include a whiteboard walkthrough.
 */
export function DoubtDrawer({ sessionId, currentQuestion }: { sessionId: string; currentQuestion: CurrentQuestion }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [aboutQuestion, setAboutQuestion] = useState(true);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const [watching, setWatching] = useState<number | null>(null);

  const linkToQuestion = aboutQuestion && currentQuestion !== null;

  async function send() {
    const doubtText = text.trim();
    if (!doubtText || pending) return;
    const id = Date.now();
    setTurns((t) => [...t, { id, question: doubtText, aboutQuestion: linkToQuestion }]);
    setText("");
    setPending(true);
    const r = await askDoubt({ sessionId, doubtText, questionId: linkToQuestion ? currentQuestion.id : undefined });
    setPending(false);
    setTurns((t) => t.map((turn) => (turn.id === id ? (r.ok ? { ...turn, reply: r.data } : { ...turn, error: r.message }) : turn)));
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>💬 Ask a Doubt</SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Ask a Doubt</SheetTitle>
          <SheetDescription>
            Ask anything about this session. I&apos;ll guide you step by step without spoiling answers you haven&apos;t tried yet.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
          {turns.length === 0 && (
            <p className="text-muted-foreground text-sm">
              Try: &ldquo;Why do we split the middle term?&rdquo; or &ldquo;When should I use the quadratic formula instead of factorising?&rdquo;
            </p>
          )}
          {turns.map((turn) => (
            <div key={turn.id} className="space-y-2">
              <div className="bg-muted ml-8 rounded-lg p-3 text-sm">
                {turn.question}
                {turn.aboutQuestion && <span className="text-muted-foreground block text-xs">About the current question</span>}
              </div>
              {turn.error && <p role="alert" className="text-destructive text-sm">{turn.error}</p>}
              {!turn.reply && !turn.error && <p className="text-muted-foreground text-sm" role="status">Thinking…</p>}
              {turn.reply && (
                <div className="mr-4 space-y-2 rounded-lg border p-3 text-sm">
                  <MathRenderer content={turn.reply.reply_latex} />
                  <div className="flex flex-wrap gap-1">
                    <ListenButton text={turn.reply.spoken_text} />
                    {turn.reply.storyboard_steps && (
                      <Button size="sm" variant="ghost" onClick={() => setWatching(watching === turn.id ? null : turn.id)}>
                        {watching === turn.id ? "Hide whiteboard" : "🎬 Watch on whiteboard"}
                      </Button>
                    )}
                  </div>
                  {watching === turn.id && turn.reply.storyboard_steps && (
                    <SolutionVideoPlayer steps={turn.reply.storyboard_steps} title="Whiteboard walkthrough" />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          className="space-y-2 border-t p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type your doubt… (you can write maths like $x^2 - 5x + 6 = 0$)"
            maxLength={1000}
            rows={3}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <label className={`flex items-center gap-2 text-xs ${currentQuestion ? "" : "text-muted-foreground"}`}>
              <input
                type="checkbox"
                checked={linkToQuestion}
                disabled={!currentQuestion}
                onChange={(e) => setAboutQuestion(e.target.checked)}
              />
              About the current practice question
            </label>
            <Button type="submit" size="sm" disabled={pending || !text.trim()}>
              {pending ? "Asking…" : "Ask"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
