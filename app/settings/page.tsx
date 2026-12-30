import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/app/header";
import { accountName } from "@/lib/account-name";
import { contentsOf } from "@/lib/delete-account";
import { MAX_NAME } from "@/lib/report-rules";
import { getUser } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/workspaces";
import { changeName } from "./actions";
import { DeleteAccount } from "./delete-account";
import { SettingsForm } from "./form";
import { PasswordForm } from "./password";
import { SignOut } from "./sign-out";

export const metadata: Metadata = { title: "Settings · Retake" };

export default async function SettingsPage() {
  const user = await getUser();
  if (!user?.email) redirect("/sign-in?next=/settings&new=1");
  const [workspace, name, contents] = await Promise.all([getWorkspace(), accountName(user), contentsOf(user)]);
  const nameThere = workspace?.members.find((member) => member.id === user.id)?.name;
  const others = workspace?.isOwner ? workspace.members.length - 1 : 0;

  return (
    <>
      <Header>
        <Link href="/" className="link text-muted">
          Your bugs
        </Link>
      </Header>
      <main className="col page">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-bold">Settings</h1>
          <Part
            title="Name"
            about={`Shown next to your replies${workspace ? ", and to everyone in your workspace" : ""}.`}
          >
            <SettingsForm name="Name" action={changeName} label="Save name" done="Name saved.">
              <label className="font-bold">
                Your name
                <input
                  name="name"
                  defaultValue={nameThere ?? name}
                  required
                  pattern=".*\S.*"
                  maxLength={MAX_NAME}
                  autoComplete="name"
                  className="field mt-1.5 block w-full"
                />
              </label>
            </SettingsForm>
          </Part>
          <Part title="Password" about="Changing it signs you out on your other devices.">
            <PasswordForm email={user.email} />
          </Part>
          <Part title="Sign out" about={`You are signed in as ${user.email}.`}>
            <SignOut />
          </Part>
          <Part title="Delete account" about="Deletes your bugs, your videos and your sign-in.">
            {others > 0 ? (
              <>
                <p className="mb-4 text-pretty wrap-anywhere">
                  You own the workspace “{workspace?.name}”, and{" "}
                  {others === 1 ? "one other person is" : `${others} other people are`} in it. Remove them
                  first, then you can delete your account.
                </p>
                <Link href="/workspace" className="btn btn-secondary">
                  See the members
                </Link>
              </>
            ) : (
              <DeleteAccount {...contents} ownWorkspace={workspace?.isOwner ? workspace.name : undefined} />
            )}
          </Part>
        </div>
      </main>
    </>
  );
}

/** One thing to change. On a computer what it is stands beside it. */
function Part({ title, about, children }: { title: string; about: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={title}
      className="mt-6 grid gap-4 border-t border-line pt-6 md:grid-cols-[1fr_24rem] md:gap-8"
    >
      <div className="min-w-0">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="mt-1 text-pretty wrap-anywhere text-muted">{about}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}
