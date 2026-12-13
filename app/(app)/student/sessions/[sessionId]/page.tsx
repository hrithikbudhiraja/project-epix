import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { MathRenderer } from "@/components/math-renderer";
import { SessionWorkspace } from "@/components/student/session-workspace";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";

export default function SessionPage(props: PageProps<"/student/sessions/[sessionId]">) {
  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading session…</p>}>
        <Workspace {...props} />
      </Suspense>
    </main>
  );
}

async function Workspace({ params }: PageProps<"/student/sessions/[sessionId]">) {
  const { sessionId } = await params;
  if (!z.uuid().safeParse(sessionId).success) notFound();

  const supabase = await createClient();
  const { data: session } = await supabase
    .from("sessions")
    .select("id, title, order_index, duration_mins, summary_md, concept_video_url, chapters(id, title, order_index)")
    .eq("id", sessionId)
    .maybeSingle();
  if (!session || !session.chapters) notFound();
  const chapter = session.chapters;

  const learn = (
    <div className="space-y-4">
      {session.concept_video_url ? (
        <video controls preload="metadata" className="aspect-video w-full rounded-xl border bg-black" src={session.concept_video_url} />
      ) : (
        <div className="bg-muted/40 text-muted-foreground flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed text-center">
          <span className="text-3xl" aria-hidden>▶</span>
          <p className="font-medium">Concept video coming soon</p>
          <p className="text-sm">A short narrated explainer for this session will appear here.</p>
        </div>
      )}
      <section aria-labelledby="summary-heading" className="rounded-xl border p-4">
        <h2 id="summary-heading" className="mb-2 font-semibold">Concept summary</h2>
        {session.summary_md ? (
          <MathRenderer content={session.summary_md} />
        ) : (
          <p className="text-muted-foreground text-sm">Summary coming soon.</p>
        )}
      </section>
    </div>
  );

  return (
    <>
      <nav className="text-muted-foreground mb-4 text-sm">
        <Link href="/student" className="hover:underline">Chapters</Link>
        {" / "}
        <Link href={`/student/chapters/${chapter.id}`} className="hover:underline">
          Chapter {chapter.order_index}: {chapter.title}
        </Link>
      </nav>
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{session.title}</h1>
        <Badge variant="outline">{session.duration_mins} min session</Badge>
      </header>
      <SessionWorkspace sessionId={session.id} learn={learn} />
    </>
  );
}
