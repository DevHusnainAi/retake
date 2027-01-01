import { Icon } from "@/app/icons";
import { Note, POSTERS } from "./note";
import css from "./posters.module.css";
import things from "./things.module.css";

const SAID: [string, string, string[]][] = [
  ["Omar", "0:07", ["The orange one. So warm.", "The pink one. No contest.", "The green one. So bold."]],
  ["Priya", "0:12", ["I can read it from across the street.", "Yes, much easier to read the date now.", "Two letters, and I still get it."]],
  ["Jonas", "0:16", ["Can we use the pink one online?", "Can we use the green one online?", "Can we use the orange one online?"]],
];

/** The posters in the video, and what everyone says about the one that the visitor picks. */
export const Posters = () => (
  <div className={`${things.window} ${css.posters}`}>
    <div className={css.board} role="radiogroup" aria-label="Which poster?">
      <span>Night Market, posters</span>
      <span>Round 2</span>
      {POSTERS.map((color) => (
        <label key={color}>
          <input type="radio" name="poster" value={color} defaultChecked={color === "pink"} aria-label={`The ${color} poster`} />
          {/* eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small */}
          <img src={`/landing/posters/${color}.webp`} width={396} height={630} alt="" />
          <Icon name="check" />
        </label>
      ))}
    </div>
    {SAID.map(([name, at, text], i) => (
      <Note key={name} name={name} at={at} text={text} come={63 + i * 4} />
    ))}
    <div className={css.track}>
      <i />
    </div>
  </div>
);
