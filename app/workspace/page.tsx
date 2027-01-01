import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountButton } from "@/app/account-button";
import { Header } from "@/app/header";
import { Part } from "@/app/settings/part";
import { Card } from "@/app/sign-in/card";
import { accountName } from "@/lib/account-name";
import { getUser } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/workspaces";
import { Invite } from "./invite";
import { Members } from "./members";
import { NameForm } from "./name-form";

export const metadata: Metadata = { title: "Workspace · Retake" };

/** Who is in the workspace, or a form to create one. */
export default async function WorkspacePage() {
  const user = await getUser();
  if (!user?.email) redirect("/sign-in?next=/workspace&new=1");
  const workspace = await getWorkspace();

  if (!workspace) {
    return (
      <>
        <Header>
          <AccountButton user={user} name={await accountName(user)} />
        </Header>
        <main className="col middle">
          <Card title="Create a workspace" about="A shared list of videos for your team. Next, you invite people with a link.">
            <NameForm yourName={await accountName(user)} />
          </Card>
        </main>
      </>
    );
  }

  const { id, name, members, isOwner, inviteToken } = workspace;
  return (
    <>
      <Header>
        <Link href={`/?in=${id}`} className="link text-muted">
          See the videos
        </Link>
        <AccountButton user={user} name={members.find((member) => member.id === user.id)?.name} />
      </Header>
      <main className="col page">
        <div className="mx-auto max-w-3xl">
          <h1 className="title wrap-anywhere">{name}</h1>
          <p className="mt-1 max-w-prose text-pretty text-muted">
            Everyone here can watch its videos, comment and record them again. Only the person who made a video can delete it or
            turn its link off.
          </p>
          {inviteToken && (
            <Part title="Invite people" about="Anyone with this link can join and see every video in this workspace.">
              <Invite token={inviteToken} />
            </Part>
          )}
          <Part title="Members" about={members.length === 1 ? "Only you so far." : `${members.length} people.`}>
            <Members members={members} you={user.id} canRemove={isOwner} />
          </Part>
        </div>
      </main>
    </>
  );
}
