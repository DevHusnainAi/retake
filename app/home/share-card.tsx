"use client";

import { useEffect, useRef, useState } from "react";
import { useSeen, useStill } from "./motion";
import { Picture } from "./picture";
import { Card } from "./reveal";
import styles from "./home.module.css";

const FLOW = ["The bug is open", "They press “I fixed it”", "You record the retake"];
/** One beat each: open, the press, sent, your turn, and a moment longer. The number is how far FLOW is. */
const BEATS = [0, 0, 1, 2, 2];
const PHONE = [780, 1688] as const;

/** The developer's phone, pressing the button by itself. The words are the children. */
export function ShareCard({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeen(box, { threshold: 0.4 });
  const still = useStill();
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    const timer = setInterval(() => setBeat((beat) => (beat + 1) % BEATS.length), 1300);
    return () => clearInterval(timer);
  }, [seen, still]);

  return (
    <Card as="article">
      <div
        ref={box}
        className={`${styles.split} ${beat === 1 ? styles.pressing : ""} ${beat >= 2 ? styles.sent : ""}`}
      >
        <div className={styles.text}>
          {children}
          <ul className={styles.flow}>
            {FLOW.map((line, index) => (
              <li key={line} className={index <= BEATS[beat] ? styles.on : undefined}>
                {line}
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.phone}>
          <div>
            <Picture name="phone1" size={PHONE} alt="A bug on a phone, with an I fixed it button" />
            <Picture name="phone2" size={PHONE} />
            <span className={styles.finger} />
          </div>
        </div>
      </div>
    </Card>
  );
}
