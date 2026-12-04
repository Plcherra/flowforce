-- Additive only: default submitted_at on insert (client also sets submitted_at explicitly).
alter table public.form_submissions
  alter column submitted_at set default timezone('utc', now());