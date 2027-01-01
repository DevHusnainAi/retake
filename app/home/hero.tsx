import Link from "next/link";
import css from "./hero.module.css";
import { Unfinished } from "./unfinished";

/** The first words of the page. */
export const Hero = () => (
  <div className={css.hero}>
    <h1>Say it once.</h1>
    <p>Record your screen and yourself. Send one link. Everyone watches when it suits them.</p>
    <div className={css.buttons}>
      <Link href="/record" className={css.record}>
        <i />
        Record a video
      </Link>
      <a href="#sample" className={css.glass}>
        Try a sample
      </a>
    </div>
    <Unfinished />
  </div>
);
