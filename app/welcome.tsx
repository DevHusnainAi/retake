import Link from "next/link";
import { EXAMPLE } from "@/lib/example";
import { BigWord } from "./home/big-word";
import { Compare, Facts, Features, Questions } from "./home/sections";
import styles from "./home/home.module.css";
import { Picture } from "./home/picture";
import { Pill } from "./home/pill";
import { RecordButton } from "./home/record-button";
import { Reveal } from "./home/reveal";
import { StepPlayer } from "./home/step-player";
import { TopBar } from "./home/top-bar";
import { Unfinished } from "./home/unfinished";
import { Views } from "./home/views";
import { Window } from "./home/window";
import { siteFonts } from "./site-fonts";

/** The home page of someone without bugs: what Retake does. Its look is its own, not the one of the app. */
export function Welcome() {
  return (
    <div className={`${siteFonts} ${styles.page}`}>
      <TopBar />
      <main id="top">
        <Unfinished />
        <div className={`${styles.hero} ${styles.wide}`}>
          <Pill />
          <h1>
            Show the bug. <span>Prove it’s fixed.</span>
          </h1>
          <p className={styles.lede}>
            Record what goes wrong. After the fix, record it again. Retake plays both side by side, matched step by step,
            so anyone can see it works.
          </p>
          <div className={styles.actions}>
            <RecordButton />
            <Link className={`${styles.button} ${styles.secondary}`} href={`/r/${EXAMPLE}`}>
              Open an example
              <svg
                className={styles.go}
                viewBox="0 0 24 24"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
          <p className={styles.facts}>
            <span>No sign-up to try</span>
            <span>Records in Chrome</span>
            <span>Anyone with the link can watch</span>
          </p>
          <Views />
        </div>

        <section id="how" className={styles.column}>
          <Reveal className={styles.head}>
            <h2>Same steps, side by side.</h2>
            <p>
              Two recordings never run at the same speed. In Retake, the faster side waits, so you always compare the same
              moment. Pick a step.
            </p>
          </Reveal>
          <StepPlayer />
        </section>

        <Features />
        <Compare />
        <Facts />
        <Questions />

        <section className={`${styles.column} ${styles.end}`}>
          <Reveal as="h2">Don’t say it’s fixed. Show it.</Reveal>
          <Reveal as="p">No sign-up. Just press record.</Reveal>
          <Reveal className={styles.actions}>
            <RecordButton />
          </Reveal>
          <Reveal className={styles.frame}>
            <Window>
              <Picture name="library" size={[2720, 1700]} alt="The Retake library" />
            </Window>
          </Reveal>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/** What comes before it: the top. The rest rises in from nothing anyway, so it is not there twice. */
export const WelcomeLoading = () => (
  <div className={`${siteFonts} ${styles.page}`}>
    <TopBar />
  </div>
);

const Footer = () => (
  <footer className={styles.footer}>
    <div className={styles.glow} />
    <div className={styles.wide}>
      <div className={styles.last}>
        <p>
          Loom shows the problem. <span>Retake proves it’s fixed.</span>
        </p>
        <div className={styles.links}>
          <a href="#how">How it works</a>
          <Link href="/record">Record a bug</Link>
          <a href="#features">Features</a>
          <Link href="/sign-in">Sign in</Link>
          <a href="#compare">Compare</a>
          <a href="#questions">Questions</a>
        </div>
      </div>
      <div className={styles.fine}>
        <span>© 2026 Retake</span>
        <span>
          Designed on the <s>first</s> second take.
        </span>
      </div>
      <BigWord />
    </div>
  </footer>
);
