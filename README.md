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
   pnpm db:seed             # chapters + sessions, then 12 practice questions (idempotent)
   pnpm db:types            # regenerates lib/supabase/database.types.ts
   ```
4. Start the dev server: `pnpm dev`, then open http://localhost:3000 and create an account.

If email confirmation is on in Supabase Auth, add `http://localhost:3000/auth/callback` to **Auth → URL Configuration → Redirect URLs**.

## Scripts

| Script           | What it does                                    |
| ---------------- | ----------------------------------------------- |
| `pnpm typecheck` | Generates Next route types, then runs `tsc --noEmit` |
| `pnpm lint`      | ESLint                                          |
| `pnpm test`      | Vitest unit tests (progression, selection, math parsing) |
| `pnpm build`     | Production build                                |

## Layout

```
app/(auth)/login        sign in / sign up (server actions)
app/(app)/student       chapter list → chapter (sessions + badges) → session workspace (Learn / Practice)
app/api/practice/*      POST next | submit (Zod-validated, auth from session cookie)
app/api/tts             POST { text, language_code? } → Sarvam bulbul:v4-flash WAV data URL + duration
app/api/doubt           POST { sessionId, questionId?, doubtText?, mode: hint|doubt } → Socratic explainer
app/auth/callback       email-confirmation code exchange
proxy.ts                session refresh + auth gate (Next 16 "middleware")
lib/supabase/           browser, server, admin (service-role) clients + DB types
lib/types/domain.ts     shared Zod schemas (Tier, Role, options_json…)
lib/ai/                 questionSelector.ts, evaluator.ts, explainer.ts (+ claude.ts, leak-guard.ts)
lib/tts/                Sarvam client (server), WAV duration/merge, browser fetch + useListen hook
components/video/       Remotion MathSolutionComposition + <SolutionVideoPlayer /> (@remotion/player)
components/student/     practice card, hint panel, "Ask a Doubt" drawer, Listen button
lib/practice/           pure progression + selection rules (unit-tested)
components/math-renderer.tsx  <MathRenderer /> for prose with $…$ / $$…$$
scripts/                offline bank/video generation (later milestone)
supabase/migrations     schema + RLS
supabase/seed.sql       NCERT chapters & placeholder sessions
supabase/seed_questions.sql  12 NCERT practice questions (Ch. 4, Session 1)
```

## AI tutor & narrated videos (Milestone 3)

- Set `ANTHROPIC_API_KEY` (explainer, model `claude-opus-5-5`) and `SARVAM_API_KEY` (TTS) in `.env.local`, then restart `pnpm dev`. Both are optional. Without Sarvam, videos play silently at about 4 s per step. Without Anthropic, the hint and doubt panels show "AI tutor unavailable".
- Hints never reveal the answer. Every hint passes through `lib/ai/leak-guard.ts`, which checks for the option letter, the option value and the final step. A hint that leaks is regenerated once; if it leaks again, a safe generic hint is shown instead. Doubts about a question the student hasn't answered yet go through the same guard.
- TTS runs live and is cached on the server (LRU) and in the browser. This is a deliberate MVP deviation from CLAUDE.md §4. The batch pipeline will pre-generate audio later.
- **Remotion licence:** Remotion is free for individuals and for companies of up to 3 people. Larger companies need a company licence (remotion.dev/license). `acknowledgeRemotionLicense` only silences the console notice.

## Security model

- Browsers read data only through RLS as the signed-in user.
- `questions.correct_answer`, `solution_storyboard_json` and `solution_video_url` cannot be read by clients (column-level grants). Grading uses the service-role client in `lib/supabase/admin.ts`.
- `student_progress` and `attempt_logs` can be read by the student and their tutor. Only the server writes them.
- Users can change only their own `full_name`. `role` and `tutor_id` are managed by admins.
