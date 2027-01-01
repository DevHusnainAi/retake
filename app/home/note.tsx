import { when } from "./moment";
import css from "./note.module.css";
import { Person } from "./pictures";

export const POSTERS = ["orange", "pink", "green"];

/** What someone says to each of the posters, in the same order. Only the one that the visitor picked shows. */
export const Note = ({ name, at, text, come }: { name: string; at: string; text: string[]; come?: number }) => (
  <p className={css.note} data-name={name} style={come ? when(come) : undefined}>
    <Person name={name} />
    <span>
      {name} <em>{at}</em>
    </span>
    {text.map((words, i) => (
      <q key={words} data-for={POSTERS[i]}>
        {words}
      </q>
    ))}
  </p>
);
