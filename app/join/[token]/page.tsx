import type { Metadata } from "next";
import Link from "next/link";
import { Header, Message } from "@/app/header";
import { Card } from "@/app/sign-in/card";
import { NameForm } from "@/app/workspace/name-form";
import { accountName } from "@/lib/account-name";
import { getUser } from "@/lib/supabase/server";
import { getInvite, getWorkspace } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Join a workspace · Retake", robots: { index: false }, referrer: "no-referrer" };

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  return (
    <>
      <Header />
      <main className="col middle">
        <Join token={token} />
      </main>
    </>
  );
}

/** What an invite link opens. That depends on who opens it. */
async function Join({ token }: { token: string }) {
  const [invite, user, workspace] = await Promise.all([getInvite(token), getUser(), getWorkspace()]);
  if (!invite) {
    return (
      <Message
        title="This invite link does not work any more"
        action={
          <Link href="/" className="btn btn-primary">
            Go to Retake
          </Link>
        }
      >
        It was replaced by a newer one. Ask the person who sent it for the new link.
      </Message>
    );
  }

  const { workspaceName } = invite;
  if (workspace) {
    const isHere = workspace.id === invite.workspaceId;
    return (
      <Message
        title={isHere ? `You are in ${workspaceName}` : `You are already in ${workspace.name}`}
        action={
          <Link href={`/?in=${workspace.id}`} className="btn btn-primary max-w-full">
            <span className="truncate">Open {workspace.name}</span>
          </Link>
        }
      >
        {isHere
          ? "You already joined, so there is nothing left to do here."
          : `You can be in one workspace at a time. To join ${workspaceName}, open this link with another account.`}
      </Message>
    );
  }

  const about = "You can watch its videos, comment and record them again. Everyone in it sees the videos you record there.";
  if (user?.email) {
    return (
      <Card title={`Join ${workspaceName}`} about={about}>
        <NameForm yourName={await accountName(user)} invite={{ token, workspaceName }} />
      </Card>
    );
  }
  return (
    <Card title={`Join ${workspaceName}`} about={about}>
      <div className="flex flex-col gap-3">
        <Link href={`/sign-in?next=/join/${token}&new=1`} className="btn btn-primary btn-big">
          Create an account
        </Link>
        <Link href={`/sign-in?next=/join/${token}`} className="btn btn-secondary btn-big">
          Sign in
        </Link>
      </div>
      <p className="mt-4 text-sm text-pretty text-muted">You come back here to join.</p>
    </Card>
  );
}
