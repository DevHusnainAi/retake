import { Face } from "./face";
import css from "./morning.module.css";
import { Picture } from "./pictures";
import things from "./things.module.css";

/** Heights of the voice while recording: any calm row of numbers will do. */
const WAVE = Array.from({ length: 34 }, (_, i) => Math.round(18 + 70 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.6))));

/** The window that records. */
export const Morning = () => (
  <div className={`${things.window} ${css.first}`}>
    <Picture name="show" />
    <Face />
    <div className={`${things.pill} ${css.voice}`}>
      <b />
      <span className={css.clock} />
      {WAVE.map((height, i) => (
        <i key={i} style={{ height: `${height}%` }} />
      ))}
    </div>
  </div>
);
