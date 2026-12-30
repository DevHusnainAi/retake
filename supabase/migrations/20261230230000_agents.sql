-- Coding agents: a key acts as its owner, and what an agent writes says so.
--
-- Only adds, and one check gets looser. No row changes. A key itself is never stored, only its hash, and
-- nobody can read this table from a browser: there is no policy and no grant. Every call goes through the server.
begin;
set local lock_timeout = '5s';

create table public.agent_keys (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- SHA-256 of the key, in hex. The key is 32 random bytes, so it needs no salt.
  hash text not null unique check (hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  -- The minute that is being counted, and the calls in it.
  minute_start timestamptz not null default now(),
  calls integer not null default 0
);
create index agent_keys_owner on public.agent_keys (owner);
alter table public.agent_keys enable row level security;
revoke all on public.agent_keys from anon, authenticated;
grant all on public.agent_keys to service_role;

-- The name of the key that wrote it. Null for a person.
alter table public.replies add column agent text check (char_length(agent) between 1 and 40);
alter table public.fix_claims add column agent text check (char_length(agent) between 1 and 40);

-- An agent also says how to check each step, so it gets more room. People keep 300.
alter table public.replies drop constraint replies_text_check;
alter table public.replies add constraint replies_text_check
  check (char_length(text) between 1 and case when agent is null then 300 else 2000 end);

-- Ten keys for each person. The lock makes two at once wait for each other.
create function public.create_agent_key(for_owner uuid, key_name text, key_hash text) returns boolean
  language plpgsql set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('agent_keys' || for_owner::text, 0));
  if (select count(*) from public.agent_keys where owner = for_owner) >= 10 then
    return false;
  end if;
  insert into public.agent_keys (owner, name, hash) values (for_owner, key_name, key_hash);
  return true;
end $$;

-- Who a key belongs to. Counts the call in the same step, so many at once cannot get past the limit.
-- Nothing comes back for a key that is unknown or removed.
create function public.use_agent_key(key_hash text, most integer)
  returns table (key_id uuid, key_owner uuid, key_name text, allowed boolean)
  language sql set search_path = ''
  as $$
  update public.agent_keys k set
    last_used_at = now(),
    minute_start = case when k.minute_start < now() - interval '1 minute' then now() else k.minute_start end,
    calls = case when k.minute_start < now() - interval '1 minute' then 1 else k.calls + 1 end
  where k.hash = key_hash
  returning k.id, k.owner, k.name, k.calls <= most;
$$;

-- "I fixed it" from an agent, with its note, or nothing at all. False when a fix is in already, a retake waits
-- for its result, or a person has said that it is fixed. The server has checked before that they may see it.
create function public.agent_marks_fixed(for_report uuid, agent_name text, note text) returns boolean
  language plpgsql set search_path = ''
  as $$
begin
  update public.reports r set fix_claimed_at = now()
  where r.id = for_report and r.fix_claimed_at is null
    and not exists (
      select 1 from (
        select verdict from public.recordings
        where report_id = for_report and kind = 'retake' order by created_at desc limit 1
      ) newest where newest.verdict is distinct from 'still_broken'
    );
  if not found then
    return false;
  end if;
  -- The trigger has just added the claim.
  update public.fix_claims set agent = agent_name
  where id = (select max(id) from public.fix_claims where report_id = for_report);
  insert into public.replies (report_id, name, text, from_link, agent, created_at)
  values (for_report, agent_name, note, false, agent_name, now() + interval '1 millisecond');
  return true;
end $$;

revoke all on function public.create_agent_key(uuid, text, text) from public, anon, authenticated;
revoke all on function public.use_agent_key(text, integer) from public, anon, authenticated;
revoke all on function public.agent_marks_fixed(uuid, text, text) from public, anon, authenticated;
grant execute on function public.create_agent_key(uuid, text, text) to service_role;
grant execute on function public.use_agent_key(text, integer) to service_role;
grant execute on function public.agent_marks_fixed(uuid, text, text) to service_role;

commit;
