-- Non-destructive: ensure form_submissions.submitted_at is set on insert and backfill bad rows.
update public.form_submissions
set submitted_at = timezone('utc', now())
where submitted_at is null
   or submitted_at < timestamptz '1971-01-01';

alter table public.form_submissions
  alter column submitted_at set default timezone('utc', now());