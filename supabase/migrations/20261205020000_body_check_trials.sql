-- Know your stats: every member gets ONE free check. This records that it's been used.
-- Only the body-check Edge Function (service role) adds rows. Members can see their own row (so the
-- app knows whether to offer the free check) but can't add or delete it, so deleting a check's
-- result doesn't give another free one. Deleting the account removes it (on delete cascade).
create table if not exists public.body_check_trials (
  user_id uuid primary key references auth.users (id) on delete cascade,
  used_at timestamptz not null default now()
);

alter table public.body_check_trials enable row level security;

drop policy if exists "see own free check" on public.body_check_trials;
create policy "see own free check" on public.body_check_trials
  for select to authenticated using (user_id = (select auth.uid()));
