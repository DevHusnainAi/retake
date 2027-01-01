import { Person, Picture } from "./pictures";
import { WALL } from "./sample-data";
import css from "./wall.module.css";

/** Top, right, bottom and left. */
const spot = ([left, top, width]: number[]) => `${top}vh ${100 - left - width}vw auto ${left}vw`;

/** Between the night and the morning: everything that could be a video, flying by. */
export const Wall = () => (
  <div className={css.wall}>
    <h2>None of this needs a meeting.</h2>
    <p>A choice, a question, a bug, a plan. Show it once.</p>
    <div aria-hidden="true">
      {WALL.map(([file, title, name, length, near, wide, phone]) => (
        <figure
          key={file}
          data-phone={phone ? "" : undefined}
          style={{ "--near": near, "--wide": spot(wide), "--phone": phone && spot(phone) } as React.CSSProperties}
        >
          <Picture name={`wall/${file}`} />
          <figcaption>
            <Person name={name} /> {title}
            <em>{length}</em>
          </figcaption>
        </figure>
      ))}
    </div>
  </div>
);
