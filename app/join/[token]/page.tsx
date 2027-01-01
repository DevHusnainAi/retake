import type { Metadata } from "next";
import Link from "next/link";
import { AccountButton } from "@/app/account-button";
import account from "@/app/account-pages/account-pages.module.css";
import { Frame, Sheet, Top } from "@/app/account-pages/frame";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { NameForm } from "@/app/workspace/name-form";
import { accountName } from "@/lib/account-name";
import { getUser } from "@/lib/supabase/server";
import { getInvite, getWorkspace } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Join a workspace · Retake", robots: { index: false }, referrer: "no-referrer" };

/** What an invite link opens. That depends on who opens it. */
export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const [invite, user, workspace] = await Promise.all([getInvite(token), getUser(), getWorkspace()]);
  if (!invite) {
    return (
      <Says title="This invite link does not work any more" next={{ href: "/", label: user ? "Go to your videos" : "Go to Retake" }}>
        There is a newer one. Ask the person who sent it for the new link.
      </Says>
    );
  }

  const { workspaceName, from } = invite;
  if (workspace) {
    const isHere = workspace.id === invite.workspaceId;
    return (
      <Says
        title={isHere ? `You are in ${workspaceName}` : `You are already in ${workspace.name}`}
        next={{ href: `/?in=${workspace.id}`, label: `Open ${workspace.name}` }}
      >
        {isHere
          ? "You already joined, so there is nothing left to do here."
          : `You can be in one workspace at a time. To join ${workspaceName}, open this link with another account.`}
      </Says>
    );
  }

  const name = user?.email ? await accountName(user) : undefined;
  return (
    <Frame actions={user?.email ? <AccountButton user={user} name={name} /> : null}>
      <Top title={`Join ${workspaceName}`} about={`${from} invites you to watch, comment and record videos together.`} />
      <Sheet>
        {user?.email ? (
          <NameForm yourName={name} invite={{ token, workspaceName }} />
        ) : (
          <>
            <Link href={`/sign-in?next=/join/${token}&new=1`} className={`${account.go} grid place-items-center`}>
              Create an account
            </Link>
            <p className={account.swap}>
              Have an account?{" "}
              <Link href={`/sign-in?next=/join/${token}`} className={account.link}>
                Sign in
              </Link>
            </p>
          </>
        )}
      </Sheet>
    </Frame>
  );
}

/** A few words in the sky, and the way on. */
const Says = ({ title, next, children }: { title: string; next: { href: string; label: string }; children: React.ReactNode }) => (
  <LightPage>
    <main className={light.message}>
      <h1 className="wrap-anywhere">{title}</h1>
      <p className="wrap-anywhere">{children}</p>
      <Link href={next.href} className={`${light.solid} max-w-full`}>
        <span className="truncate">{next.label}</span>
      </Link>
    </main>
  </LightPage>
);
