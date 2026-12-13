-- Milestone 1: core schema for the CBSE Class 10 AI Tutor (see CLAUDE.md §5).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('student', 'tutor');
create type public.progress_status as enum ('not_started', 'in_progress', 'mastered');

-- ---------------------------------------------------------------------------
-- Generic updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  role       public.user_role not null default 'student',
  tutor_id   uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint profiles_tutor_not_self check (tutor_id is null or tutor_id <> id)
);
create index profiles_tutor_id_idx on public.profiles (tutor_id);

-- Auto-create a profile whenever a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    case when requested_role in ('student', 'tutor')
         then requested_role::public.user_role
         else 'student'::public.user_role
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Curriculum: chapters -> sessions -> questions
-- ---------------------------------------------------------------------------
create table public.chapters (
  id          uuid primary key default gen_random_uuid(),
  subject     text not null default 'Mathematics',
  title       text not null,
  order_index int  not null,
  created_at  timestamptz not null default now(),
  unique (subject, order_index)
);

create table public.sessions (
  id                uuid primary key default gen_random_uuid(),
  chapter_id        uuid not null references public.chapters (id) on delete cascade,
  title             text not null,
  order_index       int  not null,
  duration_mins     int  not null default 30 check (duration_mins > 0),
  summary_md        text,
  concept_video_url text,
  created_at        timestamptz not null default now(),
  unique (chapter_id, order_index)
);

create table public.questions (
  id                       uuid primary key default gen_random_uuid(),
  session_id               uuid not null references public.sessions (id) on delete cascade,
  tier                     smallint not null check (tier between 1 and 3),
  concept_tag              text not null,
  prompt_latex             text not null,
  -- MCQ: [{ "key": "A", "text_latex": "..." }, ...]; null for numeric/short answers.
  options_json             jsonb,
  correct_answer           text not null,
  solution_storyboard_json jsonb,
  solution_video_url       text,
  is_verified              boolean not null default false,
  created_at               timestamptz not null default now()
);
-- Supports questionSelector: unseen questions by session, tier and concept.
create index questions_selector_idx on public.questions (session_id, tier, concept_tag) where is_verified;

-- ---------------------------------------------------------------------------
-- Learner state
-- ---------------------------------------------------------------------------
create table public.student_progress (
  id                  uuid primary key default gen_random_uuid(),
  student_id          uuid not null references public.profiles (id) on delete cascade,
  session_id          uuid not null references public.sessions (id) on delete cascade,
  current_tier        smallint not null default 1 check (current_tier between 1 and 3),
  consecutive_correct int  not null default 0 check (consecutive_correct >= 0),
  consecutive_wrong   int  not null default 0 check (consecutive_wrong >= 0),
  weak_concept_tags   text[] not null default '{}',
  status              public.progress_status not null default 'not_started',
  updated_at          timestamptz not null default now(),
  unique (student_id, session_id)
);
create index student_progress_session_idx on public.student_progress (session_id);

create trigger student_progress_set_updated_at
  before update on public.student_progress
  for each row execute function public.set_updated_at();

create table public.attempt_logs (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.profiles (id) on delete cascade,
  question_id    uuid not null references public.questions (id) on delete cascade,
  session_id     uuid not null references public.sessions (id) on delete cascade,
  student_answer text,
  is_correct     boolean not null,
  ai_feedback    text,
  mistake_tag    text,
  created_at     timestamptz not null default now()
);
create index attempt_logs_student_session_idx on public.attempt_logs (student_id, session_id, created_at desc);
create index attempt_logs_student_question_idx on public.attempt_logs (student_id, question_id);
