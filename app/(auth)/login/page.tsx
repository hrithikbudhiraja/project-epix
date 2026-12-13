import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, signUp } from "./actions";

function param(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense>
      <LoginContent {...props} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const error = param(sp.error);
  const message = param(sp.message);
  const next = param(sp.next) ?? "/chapters";

  return (
    <main className="mx-auto grid w-full max-w-3xl gap-6 p-6 md:grid-cols-2 md:py-16">
      {(error || message) && (
        <p
          role={error ? "alert" : "status"}
          className={`md:col-span-2 rounded-md border p-3 text-sm ${error ? "border-destructive text-destructive" : ""}`}
        >
          {error ?? message}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>Welcome back.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={signIn} className="grid gap-4">
            <input type="hidden" name="next" value={next} />
            <div className="grid gap-2">
              <Label htmlFor="signin-email">Email</Label>
              <Input id="signin-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signin-password">Password</Label>
              <Input id="signin-password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <Button type="submit">Sign in</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Create account</CardTitle>
          <CardDescription>For students and tuition teachers.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={signUp} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="signup-name">Full name</Label>
              <Input id="signup-name" name="full_name" autoComplete="name" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signup-email">Email</Label>
              <Input id="signup-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signup-password">Password</Label>
              <Input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={6} required />
            </div>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">I am a</legend>
              <div className="flex gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input type="radio" name="role" value="student" defaultChecked /> Student
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" name="role" value="tutor" /> Tutor
                </label>
              </div>
            </fieldset>
            <Button type="submit" variant="outline">Create account</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
