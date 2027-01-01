import { Icon } from "@/app/icons";
import css from "./chat.module.css";
import { Person, Picture } from "./pictures";
import things from "./things.module.css";

/** The link, sent to Maya. */
export const Chat = () => (
  <div className={css.chat}>
    <div className={`${things.pill} ${css.copied}`}>
      <Icon name="check" className="size-5" /> Link copied
    </div>
    <header>
      <Person name="Maya" />
      <span>
        Maya <small>Online</small>
      </span>
      <time>09:02</time>
    </header>
    <span>Which poster are we going with?</span>
    <em>Easier to show you:</em>
    <div className={css.link}>
      <div className={css.film}>
        <Picture name="show" />
        <Icon name="play" />
        <b>0:22</b>
      </div>
      <strong>Posters, round 2</strong>
      <small>Watch the video and leave a comment.</small>
    </div>
    <u>👀 1</u>
  </div>
);
