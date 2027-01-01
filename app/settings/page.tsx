import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountButton } from "@/app/account-button";
import { Header } from "@/app/header";
import { listKeys } from "@/lib/agent-keys";
import { accountName } from "@/lib/account-name";
import { MAX_NAME } from "@/lib/report-rules";
import { usedBy } from "@/lib/storage-use";
import { usedText } from "@/lib/storage-rules";
import { getUser } from "@/lib/supabase/server";
import { membershipOf } from "@/lib/workspaces";
import { changeName } from "./actions";
import { SettingsForm } from "./form";
import { Keys } from "./keys";
import { Part } from "./part";
import { PasswordForm } from "./password";
import { SignOut } from "./sign-out";

export const metadata: Metadata = { title: "Settings · Retake" };

export default async function SettingsPage() {
  const user = await getUser();
  if (!user?.email) redirect("/sign-in?next=/settings&new=1");
  const [membership, name, used, keys] = await Promise.all([
    membershipOf(user),
    accountName(user),
    usedBy(user.id),
    listKeys(user),
  ]);

  return (
    <>
      <Header>
        <AccountButton user={user} name={membership?.name ?? name} />
      </Header>
      <main className="col page">
        <div className="mx-auto max-w-3xl">
          <h1 className="title">Settings</h1>
          <Part
            title="Name"
            about={`Shown with your videos and comments${membership ? ", and to everyone in your workspace" : ""}.`}
          >
            <SettingsForm name="Name" action={changeName} label="Save name" done="Name saved.">
              <label className="font-bold">
                Your name
                <input
                  name="name"
                  defaultValue={membership?.name ?? name}
                  required
                  pattern=".*\S.*"
                  maxLength={MAX_NAME}
                  autoComplete="name"
                  className="field mt-1.5 block w-full"
                />
              </label>
            </SettingsForm>
          </Part>
          <Part title="Password" about="Changing it signs you out on your other devices. Keys of your AI keep working.">
            <PasswordForm email={user.email} />
          </Part>
          <Part
            title="Connect your AI"
            about="A coding agent can read the videos you can open, comment, and say “I changed it”. Only a person can say that it is done."
          >
            <Keys keys={keys} />
          </Part>
          <Part title="Storage" about="Deleting a video makes room. In a workspace, recording a video again counts for whoever made the first one.">
            <p>{usedText(used)}</p>
          </Part>
          <Part title="Workspace" about="A list of videos that you share with a team. To join one, open the link you were sent.">
            <Link href="/workspace" className="btn btn-secondary">
              {membership ? "Members and invite" : "Create a workspace"}
            </Link>
          </Part>
          <Part title="Sign out" about={`You are signed in as ${user.email}.`}>
            <SignOut />
          </Part>
        </div>
      </main>
    </>
  );
}
