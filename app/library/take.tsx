import { useState } from "react";
import { Icon } from "@/app/icons";
import styles from "./card.module.css";

type Pictures = { before: string | null; after: { still: string | null } | null };

/** Before and After as one picture. The line follows the mouse, and goes back to the middle. */
export function Take({ before, after, time, large }: Pictures & { /** How long it is, like 1:05. */ time: string; /** With a button to play it. */ large?: boolean }) {
  function follow({ pointerType, currentTarget, clientX }: React.PointerEvent<HTMLElement>) {
    if (pointerType !== "mouse") return;
    const { left, width } = currentTarget.getBoundingClientRect();
    currentTarget.dataset.held = "";
    currentTarget.style.setProperty("--x", `${((clientX - left) / width) * 100}%`);
  }

  function letGo({ currentTarget }: React.PointerEvent<HTMLElement>) {
    delete currentTarget.dataset.held;
    currentTarget.style.removeProperty("--x");
  }

  return (
    // The link around it has the words.
    <span
      aria-hidden="true"
      className={styles.take}
      data-large={large || undefined}
      onPointerMove={after ? follow : undefined}
      onPointerLeave={after ? letGo : undefined}
    >
      <Still address={before} />
      {after && (
        <>
          <span className={styles.after}>
            <Still address={after.still} />
          </span>
          <span className={styles.cut} />
          <span className={styles.chip}>Before</span>
          <span className={styles.chip}>After</span>
        </>
      )}
      <span className={`${styles.chip} ${styles.time}`}>{time}</span>
      {large && (
        <span className={styles.play}>
          <Icon name="play" className="size-6" />
        </span>
      )}
    </span>
  );
}

/** A picture of one recording. Without one it is a bit of sky. */
function Still({ address }: { address: string | null }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!address || address === broken) {
    return <span className={styles.noStill} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already small, and its address changes every time
    <img src={address} alt="" loading="lazy" decoding="async" onError={() => setBroken(address)} />
  );
}
