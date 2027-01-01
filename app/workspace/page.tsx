import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { photosOf } from "@/lib/sender";
import { accountName } from "@/lib/account-name";
import { getUser } from "@/lib/supabase/server";
import { getWorkspace, videosIn } from "@/lib/workspaces";
import { Create } from "./create";
import { WorkspaceView } from "./workspace";

export const metadata: Metadata = { title: "Workspace · Retake" };

/** Who is in the workspace, or a form to create one. */
export default async function WorkspacePage() {
  const user = await getUser();
  if (!user?.email) redirect("/sign-in?next=/workspace&new=1");
  const workspace = await getWorkspace();
  if (!workspace) return <Create email={user.email} name={await accountName(user)} />;
  const [photos, videos] = await Promise.all([photosOf(workspace.members.map(({ id }) => id)), videosIn(workspace.id)]);
  return <WorkspaceView user={{ id: user.id, email: user.email }} workspace={workspace} photos={photos} videos={videos} />;
}
