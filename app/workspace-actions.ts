"use server";

import { refresh } from "next/cache";
import { saveAccountName } from "@/lib/account-name";
import { cleanText, isId, isToken, MAX_NAME } from "@/lib/report-rules";
import { admin, getUser, type User } from "@/lib/supabase/server";
import { newToken } from "@/lib/token";

// Every change to a workspace. As in actions.ts, anyone can call these with anything.

type Failed = { error: string };
type Done = { workspaceId: string };

const NEEDS_NAME = `Enter a name of up to ${MAX_NAME} characters.`;

/** Someone who can come back: an anonymous user would lose the workspace with the browser. */
async function accountHolder() {
  const user = await getUser();
  return user?.email ? user : null;
}

/** Turns "already in a workspace" from the database into words. */
function failed(error: { code?: string }): Failed {
  if (error.code === "23505") return { error: "You are already in a workspace." };
  throw error;
}

/** Also under their replies. A leftover old name there is no reason to say that this failed. */
const keepName = (user: User, name: string) => saveAccountName(user, name).catch(console.error);

export async function createWorkspace(name: string, yourName: string): Promise<Done | Failed> {
  const user = await accountHolder();
  if (!user) return { error: "Add an email or sign in first." };
  const [workspace_name, member_name] = [cleanText(name, MAX_NAME), cleanText(yourName, MAX_NAME)];
  if (!workspace_name || !member_name) return { error: NEEDS_NAME };

  const { data, error } = await admin().rpc("create_workspace", {
    for_user: user.id,
    workspace_name,
    member_name,
    invite_token: newToken(),
  });
  if (error) return failed(error);
  await keepName(user, member_name);
  refresh();
  return { workspaceId: data };
}

export async function joinWorkspace(token: string, yourName: string): Promise<Done | Failed> {
  const user = await accountHolder();
  if (!user) return { error: "Add an email or sign in first." };
  const member_name = cleanText(yourName, MAX_NAME);
  if (!member_name) return { error: NEEDS_NAME };

  const old = { error: "This invite link does not work any more. Ask for a new one." };
  if (!isToken(token)) return old;
  const { data, error } = await admin().rpc("join_workspace", {
    for_user: user.id,
    member_name,
    invite_token: token,
  });
  if (error) return failed(error);
  if (!data) return old;
  await keepName(user, member_name);
  return { workspaceId: data };
}

/** The signed-in user's own workspace. Throws for members and everyone else. */
async function ownWorkspace(): Promise<{ id: string; owner: string }> {
  const user = await getUser();
  if (!user) throw new Error("Not your workspace");
  const { data, error } = await admin()
    .from("workspaces")
    .select("id, owner")
    .eq("owner", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Not your workspace");
  return data;
}

async function replaceInvite(workspaceId: string) {
  const { error } = await admin()
    .from("workspace_invites")
    .update({ token: newToken() })
    .eq("workspace_id", workspaceId);
  if (error) throw error;
}

/** The old link stops working at once. */
export async function resetInvite(): Promise<void> {
  await replaceInvite((await ownWorkspace()).id);
  refresh();
}

/** For a member. The videos they made here stay. */
export async function leaveWorkspace(): Promise<void> {
  const user = await getUser();
  if (!user) throw new Error("Signed out");
  // The database refuses this for an owner: a workspace is never without one.
  const { error } = await admin().from("workspace_members").delete().eq("user_id", user.id);
  if (error) throw error;
}

/** Only an empty one: the database refuses it while there is a video in it, also one that came just now. */
export async function deleteWorkspace(): Promise<Failed | void> {
  const { error } = await admin().from("workspaces").delete().eq("id", (await ownWorkspace()).id);
  if (error?.code === "23503") return { error: "There is a video in this workspace. Reload the page." };
  if (error) throw error;
}

/** Their reports stay. The invite link changes too, or they could walk back in with it. */
export async function removeMember(userId: string): Promise<void> {
  const workspace = await ownWorkspace();
  if (!isId(userId) || userId === workspace.owner) throw new Error("Cannot remove this person");
  await replaceInvite(workspace.id);
  const { error } = await admin()
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspace.id)
    .eq("user_id", userId);
  if (error) throw error;
  refresh();
}
