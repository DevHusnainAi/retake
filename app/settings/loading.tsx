import { getUser, guessName } from "@/lib/supabase/server";
import { GuestSettings, Settings } from "./settings";

/** The same page with what is known at once. Nothing in it can be pressed yet. */
export default async function Loading() {
  const user = await getUser();
  if (!user) return null; // on the way to the sign-in page
  return (
    <div inert>
      <p role="status" className="sr-only">
        Loading your settings…
      </p>
      {user.email ? <Settings email={user.email} name={await guessName()} keys={[]} /> : <GuestSettings />}
    </div>
  );
}
