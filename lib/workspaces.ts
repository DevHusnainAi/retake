import "server-only";
import { cache } from "react";
import { isToken } from "./report-rules";
import { admin, getUser, userClient, type User } from "./supabase/server";

// Reading workspaces. Nobody's email address is ever part of an answer.

export type Member = { id: string; name: string; isOwner: boolean };
export type Workspace = {
  id: string;
  name: string;
  isOwner: boolean;
  /** Longest here first. */
  members: Member[];
  /** For the owner only. */
  inviteToken: string | null;
};

/** The signed-in user's workspace, or null. */
export const getWorkspace = cache(async (): Promise<Workspace | null> => {
  const user = await getUser();
  if (!user) return null;
  // Row level security leaves only their own workspace, and the invite only for its owner.
  const { data, error } = await (await userClient())
    .from("workspaces")
    .select(
      `id, name, owner, workspace_invites(token),
       workspace_members!workspace_members_workspace_id_fkey(user_id, name)`,
    )
    .order("joined_at", { referencedTable: "workspace_members" })
    .maybeSingle<{
      id: string;
      name: string;
      owner: string;
      workspace_invites: { token: string } | null;
      workspace_members: { user_id: string; name: string }[];
    }>();
  if (error) throw error;
  return (
    data && {
      id: data.id,
      name: data.name,
      isOwner: data.owner === user.id,
      members: data.workspace_members.map((member) => ({
        id: member.user_id,
        name: member.name,
        isOwner: member.user_id === data.owner,
      })),
      inviteToken: data.workspace_invites?.token ?? null,
    }
  );
});

export async function videosIn(workspaceId: string): Promise<number> {
  const { count, error } = await admin().from("reports").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId);
  if (error) throw error;
  return count ?? 0;
}

/** `from` is the name of its owner, the only one who has the link to give away. */
export type Invite = { workspaceId: string; workspaceName: string; from: string };

/** What an invite link opens, before joining. Null for an old or unknown link. */
export async function getInvite(token: string): Promise<Invite | null> {
  if (!isToken(token)) return null;
  const { data, error } = await admin()
    .from("workspace_invites")
    .select("workspace_id, workspaces(name, owner:workspace_members!workspaces_owner_is_member(name))")
    .eq("token", token)
    .maybeSingle<{ workspace_id: string; workspaces: { name: string; owner: { name: string } } }>();
  if (error) throw error;
  return data && { workspaceId: data.workspace_id, workspaceName: data.workspaces.name, from: data.workspaces.owner.name };
}

/** Where someone is a member right now, and under which name. */
export async function membershipOf(
  user: User,
): Promise<{ workspaceId: string; name: string } | null> {
  const { data, error } = await admin()
    .from("workspace_members")
    .select("workspace_id, name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data && { workspaceId: data.workspace_id, name: data.name };
}
