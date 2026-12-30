-- The story of a report: replies, and every time "I fixed it" was pressed.
--
-- Only adds. reports.fix_claimed_at keeps working as it does: it is the claim that waits for a result.
-- As before there are read policies only: every write goes through the server.

begin;

create table public.fix_claims (
  id bigint generated always as identity primary key,
  report_id uuid not null references public.reports (id) on delete cascade,
  claimed_at timestamptz not null
);

create index fix_claims_report on public.fix_claims (report_id, claimed_at);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  -- As typed on the share page, or the name in the workspace. Never an email address from an account.
  name text not null check (char_length(name) between 1 and 60),
  text text not null check (char_length(text) between 1 and 300),
  -- Shown after the name, so that nobody with the link can pass for the maker. No default on purpose.
  from_link boolean not null,
  -- The retake that was open. Null when there was only the bug.
  retake_id uuid references public.recordings (id) on delete cascade,
  -- The moment: a place in the step list, or null before the first step, and the seconds since
  -- that step began. The player's own time is different beside every retake, and this is not.
  step integer check (step >= 0),
  -- NaN counts as larger than infinity here, so this refuses both.
  seconds double precision not null check (seconds >= 0 and seconds < 'infinity'),
  created_at timestamptz not null default now()
);

create index replies_report on public.replies (report_id, created_at);
create index replies_retake on public.replies (retake_id);

alter table public.fix_claims enable row level security;
alter table public.replies enable row level security;

revoke all on public.fix_claims, public.replies from anon, authenticated;
grant select on public.fix_claims, public.replies to authenticated;
grant all on public.fix_claims, public.replies to service_role;

-- These read public.reports as the same user, so its policies decide, also the
-- restrictive one: a removed member loses the story together with the report.
create policy "whoever reads the report reads its claims" on public.fix_claims
  for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id));

create policy "whoever reads the report reads its replies" on public.replies
  for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id));

-- Every new claim is kept in the same step as the column, so the two never disagree.
create function private.keep_fix_claim() returns trigger
  language plpgsql set search_path = ''
  as $$
begin
  insert into public.fix_claims (report_id, claimed_at) values (new.id, new.fix_claimed_at);
  return null;
end $$;
revoke all on function private.keep_fix_claim() from public, anon, authenticated, service_role;

-- From here on nobody can change a report until the commit, so the copy below misses no claim.
create trigger keep_fix_claim after update of fix_claimed_at on public.reports
  for each row when (old.fix_claimed_at is null and new.fix_claimed_at is not null)
  execute function private.keep_fix_claim();

insert into public.fix_claims (report_id, claimed_at)
  select id, fix_claimed_at from public.reports where fix_claimed_at is not null;

-- Anyone with the link can reply, so a report holds 200 at most. The lock makes
-- replies to one report wait for each other, or many at once would all count too few.
create function private.limit_replies() returns trigger
  language plpgsql set search_path = ''
  as $$
begin
  perform 1 from public.reports where id = new.report_id for no key update;
  if (select count(*) from public.replies where report_id = new.report_id) >= 200 then
    raise exception 'This report has 200 replies' using errcode = 'program_limit_exceeded';
  end if;
  return new;
end $$;
revoke all on function private.limit_replies() from public, anon, authenticated, service_role;

create trigger limit_replies before insert on public.replies
  for each row execute function private.limit_replies();

commit;
