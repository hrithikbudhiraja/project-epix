-- Milestone 2: each student answers a given question at most once.
-- Backs the "unseen questions" rule and stops a double-submit from being graded twice.
-- Replaces the plain (student_id, question_id) index from the init migration.
drop index if exists public.attempt_logs_student_question_idx;
create unique index attempt_logs_student_question_key
  on public.attempt_logs (student_id, question_id);
