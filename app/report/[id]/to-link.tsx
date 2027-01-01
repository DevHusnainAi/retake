"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Loading from "./loading";

/** Goes on to the link of the video. The loading page stays until that is there: redirect() would show nothing. */
export function ToLink({ token }: { token: string }) {
  const { replace } = useRouter();
  useEffect(() => replace(`/r/${token}`), [replace, token]);
  return <Loading />;
}
