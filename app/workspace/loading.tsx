import { getUser, guessName } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/workspaces";
import { Create } from "./create";
import { WorkspaceView } from "./workspace";

/** The same page with what is known at once. Nothing in it can be pressed yet. */
export default async function Loading() {
  const user = await getUser();
  if (!user?.email) return null; // on the way to the sign-in page
  const workspace = await getWorkspace();
  return (
    <div inert>
      <p role="status" className="sr-only">
        Loading…
      </p>
      {workspace ? (
        // The browser can keep this page for a while: never the secret link in it.
        <WorkspaceView user={{ id: user.id, email: user.email }} workspace={{ ...workspace, inviteToken: null }} />
      ) : (
        <Create email={user.email} name={await guessName()} />
      )}
    </div>
  );
}
