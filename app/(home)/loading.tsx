import { LibraryLoading } from "@/app/library/library-loading";
import { HomeLoading } from "@/app/home/home";
import { getUser, guessName } from "@/lib/supabase/server";

/** Its folder keeps it to this one page. Someone new has no library, so they start with the home page. */
export default async function Loading() {
  const user = await getUser();
  return user ? <LibraryLoading email={user.email} name={await guessName()} /> : <HomeLoading />;
}
