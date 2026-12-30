import { LibraryLoading } from "@/app/library/library-loading";
import { Welcome } from "@/app/welcome";
import { getUser } from "@/lib/supabase/server";

/** Its folder keeps it to this one page. Someone new has no library, so they start with the home page. */
export default async function Loading() {
  const user = await getUser();
  return user ? <LibraryLoading email={user.email} /> : <Welcome example={null} />;
}
