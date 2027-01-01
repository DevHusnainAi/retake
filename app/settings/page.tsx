import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { listKeys } from "@/lib/agent-keys";
import { contentsOf } from "@/lib/delete-account";
import { senderOf } from "@/lib/sender";
import { storageOf } from "@/lib/storage-use";
import { getUser } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/workspaces";
import { GuestSettings, Settings } from "./settings";

export const metadata: Metadata = { title: "Settings · Retake" };

export default async function SettingsPage() {
  const user = await getUser();
  if (!user) redirect("/sign-up?next=/settings");
  const { email } = user;
  if (!email) return <GuestSettings storage={await storageOf(user.id)} />;
  const [workspace, sender, storage, keys, contents] = await Promise.all([
    getWorkspace(),
    senderOf(user.id),
    storageOf(user.id),
    listKeys(user),
    contentsOf(user),
  ]);
  const name = workspace?.members.find(({ id }) => id === user.id)?.name ?? sender?.name;
  const own = workspace?.isOwner ? { name: workspace.name, others: workspace.members.length - 1 } : undefined;
  return (
    <Settings
      email={email}
      name={name}
      photo={sender?.photo}
      storage={storage}
      keys={keys}
      workspace={workspace?.name ?? null}
      contents={contents}
      own={own}
    />
  );
}
