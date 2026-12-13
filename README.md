# Epix Tutor — CBSE Class 10 AI Tutor (MVP)

Adaptive practice for CBSE Class 10 Mathematics. See [CLAUDE.md](CLAUDE.md) for product and architecture rules.

**Stack:** Next.js 16 (App Router, `proxy.ts`), TypeScript strict, Tailwind v4, shadcn/ui, KaTeX, Supabase.

## Setup

1. Install dependencies: `pnpm install`
2. Create a Supabase project, then `cp .env.example .env.local` and fill in the URL, anon (or publishable) key, service-role key and project ref.
3. Apply the schema to the hosted project:
   ```sh
   pnpm supabase login      # once per machine
   pnpm db:link             # links supabase/ to SUPABASE_PROJECT_REF
   pnpm db:push             # applies supabase/migrations/* to the linked hosted project
   pnpm db:seed             # 14 chapters + 30 sessions (idempotent)
   pnpm db:types            # regenerates lib/supabase/database.types.ts
   ```
4. Start the dev server: `pnpm dev`, then open http://localhost:3000 and create an account.

If email confirmation is on in Supabase Auth, add `http://localhost:3000/auth/callback` to **Auth → URL Configuration → Redirect URLs**.

## Scripts

| Script           | What it does                                    |
| ---------------- | ----------------------------------------------- |
| `pnpm typecheck` | Generates Next route types, then runs `tsc --noEmit` |
| `pnpm lint`      | ESLint                                          |
| `pnpm build`     | Production build                                |

## Layout

```
app/(auth)/login        sign in / sign up (server actions)
app/(app)/chapters      chapter + session list (RLS-scoped read)
app/auth/callback       email-confirmation code exchange
proxy.ts                session refresh + auth gate (Next 16 "middleware")
lib/supabase/           browser, server, admin (service-role) clients + DB types
lib/types/domain.ts     shared Zod schemas (Tier, Role, options_json…)
lib/ai/                 runtime AI functions (later milestone)
scripts/                offline bank/video generation (later milestone)
supabase/migrations     schema + RLS
supabase/seed.sql       NCERT chapters & placeholder sessions
```

## Security model

- Browsers read data only through RLS as the signed-in user.
- `questions.correct_answer`, `solution_storyboard_json` and `solution_video_url` cannot be read by clients (column-level grants). Grading uses the service-role client in `lib/supabase/admin.ts`.
- `student_progress` and `attempt_logs` can be read by the student and their tutor. Only the server writes them.
- Users can change only their own `full_name`. `role` and `tutor_id` are managed by admins.
