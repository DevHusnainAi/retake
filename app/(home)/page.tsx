import { redirect } from "next/navigation";
import { Library } from "@/app/library/library";
import { Welcome } from "@/app/welcome";
import { getLibrary } from "@/lib/library";
import { isId } from "@/lib/report-rules";
import { getExample } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/workspaces";

export default async function Home({ searchParams }: PageProps<"/">) {
  const [user, { in: place }] = await Promise.all([getUser(), searchParams]);
  if (!user) return <Welcome example={await getExample()} />;

  const workspaceId = isId(place) ? place : null;
  const [workspace, bugs] = await Promise.all([getWorkspace(), getLibrary(workspaceId)]);
  // An old address of a workspace they have left.
  if (workspaceId && workspaceId !== workspace?.id) redirect("/");
  if (bugs.length === 0 && !user.email && !workspace) return <Welcome example={await getExample()} />;
  return (
    <Library
      bugs={bugs}
      email={user.email}
      workspace={workspace && { id: workspace.id, name: workspace.name, members: workspace.members.length }}
      inWorkspace={workspaceId !== null}
    />
  );
}
