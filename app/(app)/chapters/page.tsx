import { Suspense } from "react";
import { signOut } from "@/app/(auth)/login/actions";
import { BlockMath } from "@/components/math";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export default function ChaptersPage() {
  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading chapters…</p>}>
        <ChaptersContent />
      </Suspense>
    </main>
  );
}

async function ChaptersContent() {
  const supabase = await createClient();

  const [{ data: chapters, error }, { data: claims }] = await Promise.all([
    supabase
      .from("chapters")
      .select("id, title, order_index, sessions(id, title, order_index, duration_mins)")
      .eq("subject", "Mathematics")
      .order("order_index")
      .order("order_index", { referencedTable: "sessions" }),
    supabase.auth.getClaims(),
  ]);

  return (
    <>
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">CBSE Class 10 · Mathematics</h1>
          <p className="text-muted-foreground text-sm">Signed in as {claims?.claims.email}</p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">Sign out</Button>
        </form>
      </header>

      {/* KaTeX smoke test */}
      <div className="mb-6 rounded-md border p-2">
        <BlockMath math={String.raw`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`} />
      </div>

      {error && <p role="alert" className="text-destructive">Could not load chapters: {error.message}</p>}
      {chapters?.length === 0 && (
        <p className="text-muted-foreground">No chapters yet. Run <code>pnpm db:seed</code>.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {chapters?.map((chapter) => (
          <Card key={chapter.id}>
            <CardHeader>
              <CardDescription>Chapter {chapter.order_index}</CardDescription>
              <CardTitle>{chapter.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="text-sm list-decimal space-y-1 pl-5">
                {chapter.sessions.map((s) => (
                  <li key={s.id}>
                    {s.title} <span className="text-muted-foreground">· {s.duration_mins} min</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
