"use client";

import { useEffect } from "react";
import { setSky } from "@/lib/sky";
import css from "./sky.module.css";

/**
 * The sky of the person who is here, at this hour. It is in the layout of the whole site, so that it is the same one
 * from page to page and never moves. Only a page with the shell or a LightPage shows it.
 */
export function Sky() {
  // Someone can have the page open from noon to dusk.
  useEffect(() => {
    const timer = setInterval(setSky, 60_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className={css.sky} aria-hidden="true">
      <div className={css.air}>
        <i className={css.stars} />
        <i className={css.clouds} />
      </div>
      <div className={css.high}>
        <b className={css.sun} />
      </div>
    </div>
  );
}
