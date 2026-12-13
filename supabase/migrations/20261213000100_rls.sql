-- Milestone 1: Row Level Security.
-- Principle: browsers read through RLS; all learner-state WRITES (progress,
-- attempts) happen server-side with the service-role key (evaluator.ts).

alter table public.profiles         enable row level security;
alter table public.chapters         enable row level security;
alter table public.sessions         enable row level security;
alter table public.questions        enable row level security;
alter table public.student_progress enable row level security;
alter table public.attempt_logs     enable row level security;

-- Nothing in this app is meant for signed-out visitors.
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------------
-- Helpers (security definer so policies on profiles don't recurse)
-- ---------------------------------------------------------------------------
create or replace function public.is_tutor_of(student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = student and tutor_id = (select auth.uid())
  );
$$;

create or replace function public.my_tutor_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select tutor_id from public.profiles where id = (select auth.uid());
$$;

revoke execute on function public.is_tutor_of(uuid) from public, anon;
revoke execute on function public.my_tutor_id() from public, anon;
grant execute on function public.is_tutor_of(uuid) to authenticated;
grant execute on function public.my_tutor_id() to authenticated;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "profiles: read self, own students, own tutor"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or public.is_tutor_of(id)
    or id = public.my_tutor_id()
  );

create policy "profiles: update self"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Users may only change their display name; role / tutor_id are admin-managed.
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- chapters & sessions: readable by any signed-in user, write via service role
-- ---------------------------------------------------------------------------
create policy "chapters: read" on public.chapters for select to authenticated using (true);
create policy "sessions: read" on public.sessions for select to authenticated using (true);
revoke insert, update, delete on public.chapters, public.sessions from authenticated;

-- ---------------------------------------------------------------------------
-- questions: only verified ones, and never the answer / worked solution
-- ---------------------------------------------------------------------------
create policy "questions: read verified"
  on public.questions for select to authenticated
  using (is_verified);

revoke all on public.questions from authenticated;
grant select (id, session_id, tier, concept_tag, prompt_latex, options_json, is_verified, created_at)
  on public.questions to authenticated;
-- correct_answer, solution_storyboard_json, solution_video_url stay server-only
-- (solution is revealed by the server after an attempt).

-- ---------------------------------------------------------------------------
-- student_progress & attempt_logs: read own or own students'; no client writes
-- ---------------------------------------------------------------------------
create policy "student_progress: read own or tutored"
  on public.student_progress for select to authenticated
  using (student_id = (select auth.uid()) or public.is_tutor_of(student_id));

create policy "attempt_logs: read own or tutored"
  on public.attempt_logs for select to authenticated
  using (student_id = (select auth.uid()) or public.is_tutor_of(student_id));

revoke insert, update, delete on public.student_progress, public.attempt_logs from authenticated;
