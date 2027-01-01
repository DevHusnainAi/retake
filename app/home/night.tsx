import css from "./night.module.css";
import { Note } from "./note";

/** The last words of the day. The moon is the full stop. */
export const LastWords = () => (
  <span className={css.end}>
    Nobody had a&nbsp;meeting
    <i />
  </span>
);

/** What Maya decides. */
export const LastNote = () => (
  <div className={css.last}>
    <Note name="Maya" at="0:20" text={["Orange it is. Off to print.", "Pink it is. Off to print.", "Green it is. Off to print."]} />
  </div>
);
