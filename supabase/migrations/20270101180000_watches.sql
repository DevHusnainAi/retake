-- How many people watched a video: one row for each browser that played it.
--
-- Only adds: a table, its limit and a function that counts. How to undo it is in docs/watch-count.md.
-- No address, no account, no name and no time. The number is made by the browser for this one video, so nobody
-- can be followed from one video to another.

begin;
set local lock_timeout = '5s';

create table public.watches (
  report_id uuid not null references public.reports (id) on delete cascade,
  watcher uuid not null,
  primary key (report_id, watcher)
);
alter table public.watches enable row level security;

-- As with the other tables, only the server writes.
revoke all on public.watches from anon, authenticated;
grant select on public.watches to authenticated;
grant all on public.watches to service_role;

-- Only whoever made the video, not their workspace. This reads public.reports as the same user, so a removed
-- member loses the count together with the report.
create policy "whoever made the report reads its watches" on public.watches
  for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id and r.owner = (select auth.uid())));

-- Anyone with the link can send numbers, so a report holds 1000 at most and then stops counting. The lock makes
-- two at once wait for each other.
create function private.limit_watches() returns trigger
  language plpgsql set search_path = ''
  as $$
begin
  perform 1 from public.reports where id = new.report_id for no key update;
  if (select count(*) from public.watches where report_id = new.report_id) >= 1000 then
    return null;
  end if;
  return new;
end $$;
revoke all on function private.limit_watches() from public, anon, authenticated, service_role;

create trigger limit_watches before insert on public.watches
  for each row execute function private.limit_watches();

-- The counts of one's own videos. It runs as whoever asks, so the policies above decide.
create function public.watch_counts() returns table (report_id uuid, watched bigint)
  language sql stable set search_path = ''
  as $$
  select w.report_id, count(*)
  from public.reports r join public.watches w on w.report_id = r.id
  where r.owner = (select auth.uid())
  group by w.report_id;
$$;
revoke all on function public.watch_counts() from public, anon;
grant execute on function public.watch_counts() to authenticated;

commit;
