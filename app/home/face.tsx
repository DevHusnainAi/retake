"use client";

import { useState } from "react";
import css from "./morning.module.css";
import { useStill } from "./motion";

/** Who is recording, in the corner of their screen. Without sound, and only a picture where the video cannot play. */
export function Face() {
  const still = useStill();
  const [failed, setFailed] = useState(false);
  const plays = !still && !failed;
  return (
    <span className={css.face}>
      <video
        key={String(plays)}
        src={plays ? "/landing/face.mp4" : undefined}
        poster="/landing/face.webp"
        autoPlay
        muted
        loop
        playsInline
        onError={() => setFailed(true)}
      />
    </span>
  );
}
