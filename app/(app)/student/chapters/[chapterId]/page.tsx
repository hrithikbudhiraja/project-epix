import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ProgressBadge } from "@/components/student/progress-badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { TierSchema } from "@/lib/types/domain";

export default function ChapterPage(props: PageProps<"/student/chapters/[chapterId]">) {
  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading sessions…</p>}>
        <ChapterSessions {...props} />
      </Suspense>
    </main>
  );
}

async function ChapterSessions({ params }: PageProps<"/student/chapters/[chapterId]">) {
  const { chapterId } = await params;
  if (!z.uuid().safeParse(chapterId).success) notFound();

  const supabase = await createClient();
  const { data: chapter } = await supabase
    .from("chapters")
    .select("id, title, order_index, sessions(id, title, order_index, duration_mins, summary_md)")
    .eq("id", chapterId)
    .order("order_index", { referencedTable: "sessions" })
    .maybeSingle();
  if (!chapter) notFound();

  // RLS: a student only sees their own progress rows.
  const { data: auth } = await supabase.auth.getClaims();
  const { data: progress } = await supabase
    .from("student_progress")
    .select("session_id, status, current_tier")
    .eq("student_id", auth?.claims.sub ?? "")
    .in("session_id", chapter.sessions.map((s) => s.id));
  const bySession = new Map(progress?.map((p) => [p.session_id, p]));

  return (
    <>
      <nav className="text-muted-foreground mb-4 text-sm">
        <Link href="/student" className="hover:underline">Chapters</Link> / Chapter {chapter.order_index}
      </nav>
      <h1 className="mb-6 text-2xl font-semibold">{chapter.title}</h1>

      <ol className="space-y-3">
        {chapter.sessions.map((s) => {
          const p = bySession.get(s.id);
          const tier = TierSchema.safeParse(p?.current_tier);
          return (
            <li key={s.id}>
              <Link href={`/student/sessions/${s.id}`} className="block rounded-xl focus-visible:outline-2">
                <Card className="transition-colors hover:bg-muted/40">
                  <CardHeader>
                    <CardDescription>Session {s.order_index} · {s.duration_mins} min</CardDescription>
                    <CardTitle>{s.title}</CardTitle>
                    <div className="pt-1">
                      <ProgressBadge status={p?.status} tier={tier.success ? tier.data : undefined} />
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
