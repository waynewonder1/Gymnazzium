-- AI body checks (Premium). Each row is one check: the cleaned-up result Claude gave.
-- Photos are NOT stored here (they stay in the member's private progress-photos folder).
-- Only the body-check Edge Function (service role) adds rows, after checking Premium, age 18+
-- and the monthly limit. Members can see and delete their own; nobody else can see them.
create table if not exists public.body_checks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  result     jsonb not null
);
create index if not exists body_checks_user_idx on public.body_checks (user_id, created_at desc);

alter table public.body_checks enable row level security;

drop policy if exists "see own body checks" on public.body_checks;
create policy "see own body checks" on public.body_checks
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "delete own body checks" on public.body_checks;
create policy "delete own body checks" on public.body_checks
  for delete to authenticated using (user_id = (select auth.uid()));
