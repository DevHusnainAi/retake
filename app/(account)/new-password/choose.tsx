"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnswerForm } from "@/app/account-pages/answer-form";
import { AskLink } from "@/app/account-pages/ask-link";
import { PasswordField } from "@/app/account-pages/fields";
import { Sheet, Top } from "@/app/account-pages/frame";
import { useInView } from "@/app/account-pages/use-in-view";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/app/settings/password-rules";
import { choosePassword } from "./actions";

/** Another link from an email can open in the same tab. It starts with an empty form. */
function onNewLink() {
  const again = () => location.reload();
  addEventListener("hashchange", again);
  return () => removeEventListener("hashchange", again);
}

/** The code is after the # of the address, which browsers never send, so no log can hold it. */
export function ChoosePassword({ children }: { /** Above the form. */ children: React.ReactNode }) {
  const token = useSyncExternalStore(onNewLink, () => location.hash.slice(1), () => null);
  const [state, setState] = useState<"saved" | { problem: string }>();

  async function choose(form: FormData) {
    const answer = await choosePassword(form);
    if ("saved" in answer) setState("saved");
    else if (answer.field === "link") setState({ problem: answer.error });
    return answer;
  }

  if (state === "saved") return <Morning />;
  if (state || token === "") {
    return (
      <>
        {/* Supabase gives one answer for an old, a used and a wrong code, so this cannot claim that it expired. */}
        {state ? (
          <Top title="This link no longer works." about={state.problem} />
        ) : (
          <Top title="This link is incomplete." about="Part of it is missing. Open it from the email again, or get a new one." />
        )}
        <Sheet>
          <AskLink label="Send a new link" />
        </Sheet>
      </>
    );
  }
  return (
    <>
      <Top title="A new password." about="Your other devices are signed out within an hour." />
      <Sheet>
        {children}
        <Choose token={token} action={choose} />
      </Sheet>
    </>
  );
}

function Choose({ token, action }: { /** Null before the address is read. */ token: string | null; action: typeof choosePassword }) {
  const form = useRef<HTMLFormElement>(null);
  useInView(form);
  return (
    <AnswerForm ref={form} name="New password" action={action} label="Save and sign in" busyLabel="Saving…">
      <input type="hidden" name="token" value={token ?? ""} />
      <PasswordField name="new" label="New password" autoComplete="new-password" minLength={MIN_PASSWORD} maxLength={MAX_PASSWORD} isNew />
    </AnswerForm>
  );
}

/** As long as the sky takes to get light. */
const DAWN = 1400;

/** It is saved, and the night is over. Then their videos open. */
function Morning() {
  const router = useRouter();
  useEffect(() => {
    router.prefetch("/");
    const timer = setTimeout(() => {
      router.replace("/");
      router.refresh();
    }, DAWN);
    return () => clearTimeout(timer);
  }, [router]);
  return (
    <div data-saved role="status">
      <Top title="Good morning." about="Your new password is saved. Here are your videos." />
    </div>
  );
}
