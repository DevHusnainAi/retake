"use client";

import { useEffect, useRef } from "react";
import { useMediaInput } from "@/app/record/inputs";
import css from "./home.module.css";

/** Someone's own camera in the corner of the sample. Nothing of it leaves the page. */
export function Yourself() {
  const cam = useMediaInput("cam", false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = cam.stream;
  }, [cam.stream]);

  return (
    <section id="camera" className={css.yourself}>
      <div className={css.words}>
        <h2>
          Put yourself <span>on stage.</span>
        </h2>
        <p>Your face sits in the corner while your screen does the rest. Try it here first.</p>
        <button type="button" className={css.camButton} aria-pressed={cam.on} onClick={cam.toggle}>
          {cam.on ? (cam.stream ? "Turn it off" : "Allow it in your browser") : "Turn on my camera"}
        </button>
        <small role="status">{cam.problem ?? "Only you can see this. It is not recorded."}</small>
      </div>
      <div className={css.stage}>
        {/* eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small */}
        <img src="/landing/flow.webp" width={1440} height={810} loading="lazy" alt="" />
        <button
          type="button"
          className={css.bubble}
          data-on={cam.stream ? true : undefined}
          onClick={cam.toggle}
          aria-label={cam.on ? "Turn off my camera" : "Turn on my camera"}
          tabIndex={-1}
        >
          {cam.stream ? <video ref={video} autoPlay muted playsInline aria-label="Your camera" /> : <span>You</span>}
        </button>
      </div>
    </section>
  );
}
