-- Workspaces: a name, its members, and one secret invite link.
--
-- Only adds. Existing reports keep an empty workspace_id, which means "Mine".
-- As before there are read policies only: every write goes through the server.

begin;

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  owner uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- The owner has a row here too. The primary key is what keeps everyone in one workspace at most.
create table public.workspace_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  -- What the others see. Never an email address.
  name text not null check (char_length(name) between 1 and 60),
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- The owner is always a member of their own workspace, so they count as being in it.
-- Checked at commit, because each of the two rows needs the other.
alter table public.workspaces add constraint workspaces_owner_is_member
  foreign key (id, owner) references public.workspace_members (workspace_id, user_id)
  deferrable initially deferred;

-- Its own table, so that members can read the workspace without reading this.
create table public.workspace_invites (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  token text not null unique check (char_length(token) >= 22)
);

-- A workspace cannot be deleted while it holds other people's reports.
-- Checked at commit, so an account and everything it owns can still go in one step.
alter table public.reports
  add column workspace_id uuid references public.workspaces (id) deferrable initially deferred,
  -- The maker's name at the time, because it must outlive their membership.
  add column maker_name text check (char_length(maker_name) between 1 and 60),
  add constraint workspace_reports_name_their_maker
    check ((workspace_id is null) = (maker_name is null));

create index reports_workspace on public.reports (workspace_id, created_at desc);

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;

revoke all on public.workspaces, public.workspace_members, public.workspace_invites
  from anon, authenticated;
grant select on public.workspaces, public.workspace_members, public.workspace_invites
  to authenticated;
grant all on public.workspaces, public.workspace_members, public.workspace_invites
  to service_role;

-- The caller's workspace, or null. Runs as its owner, because a policy on
-- workspace_members cannot read workspace_members itself. In a schema the API does not serve.
create schema private;
grant usage on schema private to authenticated;

create function private.my_workspace() returns uuid
  language sql stable security definer set search_path = ''
  as $$ select workspace_id from public.workspace_members where user_id = (select auth.uid()) $$;
revoke all on function private.my_workspace() from public, anon, service_role;
grant execute on function private.my_workspace() to authenticated;

create policy "members read their workspace" on public.workspaces
  for select to authenticated
  using (id = (select private.my_workspace()));

create policy "members read each other" on public.workspace_members
  for select to authenticated
  using (workspace_id = (select private.my_workspace()));

create policy "only the owner reads the invite" on public.workspace_invites
  for select to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner = (select auth.uid())
    )
  );

create policy "members read workspace reports" on public.reports
  for select to authenticated
  using (workspace_id = (select private.my_workspace()));

-- Also for the maker: "owners read their reports" alone would still show a removed
-- member what they made in the workspace. The recordings policies read this table
-- as the same user, so this covers recordings too.
create policy "workspace reports need membership" on public.reports
  as restrictive for select to authenticated
  using (workspace_id is null or workspace_id = (select private.my_workspace()));

create policy "members read workspace recordings" on public.recordings
  for select to authenticated
  using (
    exists (
      select 1 from public.reports r
      where r.id = report_id and r.workspace_id = (select private.my_workspace())
    )
  );

-- Creating and joining touch several rows, so each is one function: all of it happens, or none.
-- Only the server may call them. It checks who is asking and the input first.
-- Both fail with unique_violation for someone who is already in a workspace.

create function public.create_workspace(
  for_user uuid, workspace_name text, member_name text, invite_token text
) returns uuid
  language plpgsql set search_path = ''
  as $$
declare
  new_id uuid := gen_random_uuid();
begin
  insert into public.workspaces (id, name, owner) values (new_id, workspace_name, for_user);
  insert into public.workspace_members (user_id, workspace_id, name)
    values (for_user, new_id, member_name);
  insert into public.workspace_invites (workspace_id, token) values (new_id, invite_token);
  return new_id;
end $$;

-- Returns null for an unknown token. The lock makes a reset wait for a join that already
-- started, so nobody can slip in with the old token after the reset is done.
create function public.join_workspace(for_user uuid, member_name text, invite_token text)
  returns uuid
  language plpgsql set search_path = ''
  as $$
declare
  found_id uuid;
begin
  select workspace_id into found_id from public.workspace_invites
    where token = invite_token for share;
  if found_id is not null then
    insert into public.workspace_members (user_id, workspace_id, name)
      values (for_user, found_id, member_name);
  end if;
  return found_id;
end $$;

revoke all on function public.create_workspace(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.join_workspace(uuid, text, text) from public, anon, authenticated;
grant execute on function public.create_workspace(uuid, text, text, text) to service_role;
grant execute on function public.join_workspace(uuid, text, text) to service_role;

commit;
