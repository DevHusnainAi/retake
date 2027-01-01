import css from "./evening.module.css";
import { Sample } from "./sample";
import scene from "./scene.module.css";
import sky from "./sky.module.css";

/** The real player, to try. */
export const Evening = () => (
  <section className={css.evening}>
    <i className={`${sky.stars} ${css.stars}`} aria-hidden="true" />
    <h2 className={scene.title}>Go on, press play.</h2>
    <p className={scene.text}>This is the real thing. Watch it, react, and leave a comment.</p>
    <Sample />
  </section>
);
