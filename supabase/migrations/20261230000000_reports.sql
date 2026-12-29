-- Reports and their recordings.
--
-- Signed-in users (anonymous ones too) can read their own rows and nothing else.
-- Every write goes through the server, which checks the owner and the input first.
-- That is why there are no insert, update or delete policies: with them, a user
-- could point a recording at somebody else's video and have the server sign it.

create table public.reports (
  id uuid primary key,
  owner uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  share_token text not null unique check (char_length(share_token) >= 22),
  link_on boolean not null default true,
  -- Set when the developer says it is fixed, cleared by the next result.
  fix_claimed_at timestamptz,
  created_at timestamptz not null default now()
);

create index reports_owner on public.reports (owner, created_at desc);

create table public.recordings (
  id uuid primary key,
  report_id uuid not null references public.reports (id) on delete cascade,
  kind text not null check (kind in ('bug', 'retake')),
  steps jsonb not null check (jsonb_typeof(steps) = 'array'),
  -- Seconds.
  duration double precision not null check (duration > 0),
  storage_path text not null unique,
  verdict text check (verdict in ('fixed', 'still_broken')),
  created_at timestamptz not null default now(),
  check (kind = 'retake' or verdict is null)
);

create index recordings_report on public.recordings (report_id, created_at);
create unique index one_bug_per_report on public.recordings (report_id) where kind = 'bug';

alter table public.reports enable row level security;
alter table public.recordings enable row level security;

revoke all on public.reports, public.recordings from anon, authenticated;
grant select on public.reports, public.recordings to authenticated;
grant all on public.reports, public.recordings to service_role;

create policy "owners read their reports" on public.reports
  for select to authenticated
  using (owner = (select auth.uid()));

create policy "owners read their recordings" on public.recordings
  for select to authenticated
  using (
    exists (
      select 1 from public.reports r
      where r.id = report_id and r.owner = (select auth.uid())
    )
  );

-- Private, and with no policies on storage.objects: only signed URLs work.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 50 * 1024 * 1024, array['video/mp4', 'video/webm']);
