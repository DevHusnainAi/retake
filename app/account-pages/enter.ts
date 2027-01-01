/** Signs in, or creates an account. Throws what Supabase says. */
export async function enter(email: string, password: string, isNew: boolean) {
  const { browserClient } = await import("@/lib/supabase/browser");
  const { auth } = browserClient();
  if (!isNew) {
    const { error } = await auth.signInWithPassword({ email, password });
    if (error) throw error;
  } else if ((await auth.getSession()).data.session) {
    // Someone who recorded without an account keeps what they made.
    const { error } = await auth.updateUser({ email, password });
    if (error) throw error;
    // The old token still says that this user is anonymous.
    const refreshed = await auth.refreshSession();
    if (refreshed.error) throw refreshed.error;
  } else {
    const { error } = await auth.signUp({ email, password });
    if (error) throw error;
  }
}
