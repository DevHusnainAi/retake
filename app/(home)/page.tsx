import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cache } from "react";
import { Library } from "@/app/library/library";
import { Welcome } from "@/app/welcome";
import { getLibrary } from "@/lib/library";
import { isId } from "@/lib/report-rules";
import { getUser } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/workspaces";

/** What their library holds, or null for someone who sees the home page: a stranger, or a guest without bugs. */
const read = cache(async (workspaceId: string | null) => {
  const user = await getUser();
  if (!user) return null;
  const [workspace, bugs] = await Promise.all([getWorkspace(), getLibrary(workspaceId)]);
  // An old address of a workspace they have left.
  if (workspaceId && workspaceId !== workspace?.id) redirect("/");
  if (bugs.length === 0 && !user.email && !workspace) return null;
  return { user, workspace, bugs };
});

async function placeIn(searchParams: PageProps<"/">["searchParams"]) {
  const { in: place } = await searchParams;
  return isId(place) ? place : null;
}

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  if (await read(await placeIn(searchParams))) return {}; // the ones of the layout
  return {
    title: "Retake: show the bug, prove it's fixed",
    description:
      "Record a bug, then record it again after the fix. Retake plays both side by side, matched step by step.",
  };
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const workspaceId = await placeIn(searchParams);
  const library = await read(workspaceId);
  if (!library) return <Welcome />;
  const { user, workspace, bugs } = library;
  return (
    <Library
      bugs={bugs}
      email={user.email}
      workspace={workspace && { id: workspace.id, name: workspace.name, members: workspace.members.length }}
      inWorkspace={workspaceId !== null}
    />
  );
}
