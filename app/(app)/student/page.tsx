import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(auth)/login/actions";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export default function StudentHomePage() {
  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading chapters…</p>}>
        <ChapterList />
      </Suspense>
    </main>
  );
}

async function ChapterList() {
  const supabase = await createClient();
  const [{ data: chapters, error }, { data: auth }] = await Promise.all([
    supabase
      .from("chapters")
      .select("id, title, order_index, sessions(count)")
      .eq("subject", "Mathematics")
      .order("order_index"),
    supabase.auth.getClaims(),
  ]);

  return (
    <>
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">CBSE Class 10 · Mathematics</h1>
          <p className="text-muted-foreground text-sm">Signed in as {auth?.claims.email}</p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">Sign out</Button>
        </form>
      </header>

      {error && <p role="alert" className="text-destructive">Could not load chapters: {error.message}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {chapters?.map((chapter) => (
          <Link key={chapter.id} href={`/student/chapters/${chapter.id}`} className="rounded-xl focus-visible:outline-2">
            <Card className="h-full transition-colors hover:bg-muted/40">
              <CardHeader>
                <CardDescription>Chapter {chapter.order_index}</CardDescription>
                <CardTitle>{chapter.title}</CardTitle>
                <CardDescription>{chapter.sessions[0]?.count ?? 0} sessions · 30 min each</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
