"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { RoleSchema } from "@/lib/types/domain";

const SignInSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

const SignUpSchema = SignInSchema.extend({
  full_name: z.string().trim().min(1, "Name is required"),
  role: RoleSchema,
});

function fail(message: string): never {
  redirect(`/login?error=${encodeURIComponent(message)}`);
}

/** Only allow same-site relative redirects. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/chapters";
}

export async function signIn(formData: FormData) {
  const parsed = SignInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail("Enter a valid email and a password of at least 6 characters.");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) fail(error.message);

  redirect(safeNext(formData.get("next")));
}

export async function signUp(formData: FormData) {
  const parsed = SignUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error.issues[0]?.message ?? "Invalid sign-up details.");

  const { email, password, full_name, role } = parsed.data;
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, role }, // read by the handle_new_user() trigger
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });
  if (error) fail(error.message);

  // If email confirmation is enabled, there is no session yet.
  if (!data.session) {
    redirect(`/login?message=${encodeURIComponent("Check your email to confirm your account.")}`);
  }
  redirect("/chapters");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
