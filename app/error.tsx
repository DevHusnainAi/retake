"use client";

import { useEffect } from "react";
import { LightPage } from "./light/frame";
import light from "./light/light.module.css";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <LightPage>
      <main role="alert" className={light.message}>
        <h1>This page did not load</h1>
        <p>Your videos are safe. Check your connection and try again.</p>
        <button type="button" className={light.solid} onClick={() => retry()}>
          Try again
        </button>
      </main>
    </LightPage>
  );
}
