"use client";

import { useEffect } from "react";
import { Header, Message } from "./header";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <>
      <Header />
      <main className="col middle">
        <Message
          title="This page did not load"
          action={
            <button type="button" className="btn btn-primary" onClick={() => retry()}>
              Try again
            </button>
          }
        >
          Your reports are safe. Check your connection and try again.
        </Message>
      </main>
    </>
  );
}
