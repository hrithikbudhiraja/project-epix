# CLAUDE.md — CBSE Class 10 AI Tutor MVP

## 1. Project Overview
We are building an adaptive AI tutoring platform for **CBSE Class 10** students (starting with Mathematics) designed as an aid for **private tuition teachers**.
- **Core Unit:** Every chapter is broken into **30-minute learning sessions** (10 min concept video/summary + 20 min adaptive practice).
- **Student Flow:** Pick any chapter/session -> watch short narrated explainer video -> solve adaptive questions -> watch video solution or get Socratic hints on mistakes.
- **Tutor Flow:** View a dashboard of assigned students, mastery tiers per session, and common mistake patterns.
- **Timeline:** 1-month MVP. Prioritize working vertical slices over premature abstractions.

## 2. Tech Stack
- **Framework:** Next.js (App Router) + TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS + shadcn/ui + KaTeX (`katex` / `react-katex`) for math rendering
- **Database, Auth & Storage:** Supabase (PostgreSQL, Row Level Security, Supabase Storage for MP4 videos)
- **AI / LLM:** Anthropic Claude API (or Gemini API) with **Structured Outputs (Zod + JSON)**
- **Video Generation (Batch):** Remotion (React/TypeScript) + Sarvam AI TTS (Bulbul V4 Flash for Indian English / Hinglish voiceovers)
- **Deployment:** Vercel

## 3. Core Architecture & Pedagogical Rules
- **Strict Curriculum Alignment:** Strictly follow the **CBSE Class 10 NCERT (2026–27) syllabus** (14 chapters for Maths; supports both Standard 041 and Basic 241 difficulty curves).
- **Preloaded AI Question Bank + Adaptive Selection:**
  - Questions and step-by-step solutions are **pre-generated offline** in bulk via `/scripts/generate-bank.ts` (using Claude + automated answer verification) and stored in Supabase.
  - At runtime, each student receives unseen questions dynamically selected from the bank based on their `current_tier` and weak `concept_tag`s—ensuring different students get different, personalized sets.
- **No Heavy Agent Frameworks:** Implement the runtime AI layer as 3 focused server-side functions in `/lib/ai/`:
  1. `questionSelector.ts`: Queries Supabase for unseen questions matching the student's `session_id`, `current_tier`, and recent `mistake_tag`s (with randomized tie-breaking so peers get different questions).
  2. `evaluator.ts`: Grades the student's answer, diagnoses the exact mistake (`mistake_tag`), gives concise feedback, and updates `student_progress`.
  3. `explainer.ts`: Socratic doubt-solver when a student asks a follow-up question after watching a solution video. Never gives away the final answer on the first hint.
- **3-Tier Adaptive Mastery (Per Session):**
  - `Tier 1 (Foundation)`: Direct formula application and basic NCERT examples.
  - `Tier 2 (Standard)`: Multi-step textbook problems and standard board questions.
  - `Tier 3 (Mastery)`: Word problems, case-study questions, and tricky edge cases.
  - **Progression Rule:** 2 consecutive correct answers -> tier up (max 3). 2 consecutive wrong answers -> tier down (min 1) + recommend a targeted concept review.

## 4. Video Pipeline Rules (Pre-Generated)
- **Never render MP4s or call TTS live for standard questions.**
- **Batch Pipeline (`/scripts/generate-videos.ts`):**
  - Takes preloaded `sessions` (concept explainers) and `questions` (step-by-step solutions) from Supabase.
  - Uses **Sarvam AI TTS (`bulbul:v4-flash`)** for Indian English / Hinglish narration and **Remotion** to render crisp MP4s (or saves synced storyboard JSON + audio URLs for `@remotion/player`).
  - Uploads media to Supabase Storage and writes the public URL back to `concept_video_url` / `solution_video_url`.

## 5. Database Schema (Supabase PostgreSQL)
- `profiles`: `id (uuid)`, `full_name`, `role ('student' | 'tutor')`, `tutor_id (uuid, nullable)`
- `chapters`: `id`, `subject`, `title`, `order_index`
- `sessions`: `id`, `chapter_id`, `title`, `order_index`, `duration_mins (default 30)`, `summary_md`, `concept_video_url`
- `questions`: `id`, `session_id`, `tier (1 | 2 | 3)`, `concept_tag`, `prompt_latex`, `options_json`, `correct_answer`, `solution_storyboard_json`, `solution_video_url`, `is_verified (boolean)`
- `student_progress`: `id`, `student_id`, `session_id`, `current_tier (1 | 2 | 3)`, `consecutive_correct`, `consecutive_wrong`, `weak_concept_tags (text[])`, `status ('not_started' | 'in_progress' | 'mastered')`, `updated_at`
- `attempt_logs`: `id`, `student_id`, `question_id`, `session_id`, `student_answer`, `is_correct`, `ai_feedback`, `mistake_tag`, `created_at`