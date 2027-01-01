-- Deleting an account: everything in the tables that has to go, or stay, before the sign-in goes.
--
-- Only adds a function. Existing rows stay as they are. Safe to run twice.

begin;

-- All of it happens, or none. Returns why nothing happened, or null when it is done:
--   'example'  they made the bug with this share token, which the home page plays
--   'members'  somebody else is in their workspace
-- Their place in somebody else's workspace goes with the sign-in.
create or replace function public.delete_account_data(for_user uuid, example_token text)
  returns text
  language plpgsql set search_path = ''
  as $$
declare
  own_workspace uuid;
begin
  if exists (
    select 1 from public.reports where owner = for_user and share_token = example_token
  ) then
    return 'example';
  end if;

  -- At most one, because its owner is a member and everyone is in one workspace at most.
  select id into own_workspace from public.workspaces where owner = for_user;
  if own_workspace is not null then
    -- join_workspace() locks the invite too. A join that already started is counted below, and a
    -- later one finds no invite.
    perform 1 from public.workspace_invites where workspace_id = own_workspace for update;
    if exists (
      select 1 from public.workspace_members
      where workspace_id = own_workspace and user_id <> for_user
    ) then
      return 'members';
    end if;
  end if;

  -- Recordings, replies and claims go with them.
  delete from public.reports where owner = for_user;

  if own_workspace is not null then
    -- What is left was made by people who were removed. It goes to their "Mine".
    update public.reports set workspace_id = null, maker_name = null
      where workspace_id = own_workspace;
    -- The members and the invite go with it.
    delete from public.workspaces where id = own_workspace;
  end if;
  return null;
end $$;

revoke all on function public.delete_account_data(uuid, text) from public, anon, authenticated;
grant execute on function public.delete_account_data(uuid, text) to service_role;

commit;
