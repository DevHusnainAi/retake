import { createContext, use } from "react";
import styles from "./account-pages.module.css";

/** What a form says went wrong. `field` is the name of the one to change, if it is about one. */
export type Wrong = { error: string; field?: string } | null;

/** For the fields of a form: what is wrong, and the id of the text that says so. */
export const WrongContext = createContext<{ wrong: Wrong; id: string }>({ wrong: null, id: "" });

/** For a field: marked, and read out with what is wrong. "both" is the email with its password. */
export function useWrong(name: string | undefined, hint?: string) {
  const { wrong, id } = use(WrongContext);
  const isIt = wrong?.field !== undefined && (wrong.field === name || wrong.field === "both");
  return { "aria-invalid": isIt || undefined, "aria-describedby": (isIt ? id : hint) || undefined };
}

/** Its room is always there, so that nothing moves when it comes. */
export const Says = () => {
  const { wrong, id } = use(WrongContext);
  return (
    <p role="alert" id={id} className={styles.bad}>
      {wrong?.error}
    </p>
  );
};
