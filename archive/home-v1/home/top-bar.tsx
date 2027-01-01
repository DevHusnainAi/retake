"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/app/marks";
import { RecordButton } from "./record-button";
import styles from "./home.module.css";

const SECTIONS = [
  ["how", "How it works"],
  ["features", "Features"],
  ["compare", "Compare"],
  ["questions", "Questions"],
] as const;

/** The top of the page. A light slides to the section you are in, and its line fills as you read. */
export function TopBar() {
  const [away, setAway] = useState(false);
  const [here, setHere] = useState<string>();
  const spot = useRef<HTMLSpanElement>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    function place() {
      frame = 0;
      setAway(scrollY > 12);
      const line = innerHeight * 0.45;
      const at = SECTIONS.findIndex(([id]) => {
        const box = document.getElementById(id)?.getBoundingClientRect();
        if (!box || box.top > line || box.bottom <= line) return false;
        spot.current!.style.setProperty("--read", ((line - box.top) / box.height).toFixed(3));
        return true;
      });
      setHere(SECTIONS[at]?.[0]);
      if (at < 0) return;
      const link = nav.current!.querySelectorAll("a")[at];
      spot.current!.style.width = `${link.offsetWidth}px`;
      spot.current!.style.transform = `translateX(${link.offsetLeft}px)`;
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(place);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className={`${styles.top} ${away ? styles.away : ""}`}>
      <div className={`${styles.wide} ${styles.topRow}`}>
        <a className={styles.logo} href="#top">
          <Logo />
          Retake
        </a>
        <nav ref={nav} aria-label="Page" className={styles.nav}>
          <span ref={spot} className={`${styles.spot} ${here ? styles.on : ""}`} aria-hidden="true">
            <u />
          </span>
          {SECTIONS.map(([id, name]) => (
            <a key={id} href={`#${id}`} aria-current={here === id || undefined}>
              {name}
            </a>
          ))}
        </nav>
        <div className={styles.topRight}>
          <Link className={styles.quiet} href="/sign-in">
            Sign in
          </Link>
          <RecordButton small />
        </div>
      </div>
    </header>
  );
}
