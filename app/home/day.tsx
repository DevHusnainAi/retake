import { Chat } from "./chat";
import css from "./day.module.css";
import { Hero } from "./hero";
import { Moment } from "./moment";
import { Morning } from "./morning";
import { LastNote, LastWords } from "./night";
import { Phone } from "./phone";
import { Posters } from "./posters";
import { Wall } from "./wall";

/** One video through one day. Scrolling is the time. */
export const Day = () => (
  <section className={css.day}>
    <i className={css.lead} />
    <i className={css.run} id="day" />
    <div className={css.pin}>
      <Moment
        time="dawn"
        come={6}
        go={20}
        hero={<Hero />}
        from={2 * 60}
        at={9 * 60}
        title="You record."
        text="Your screen, your voice, your face. Two minutes, and you are done."
      >
        <Morning />
      </Moment>

      <Wall />

      <Moment
        time="noon"
        come={23}
        go={38}
        side="left"
        from={9 * 60}
        at={9 * 60 + 2}
        title="You send a link."
        text="One press and it is copied. Paste it anywhere."
      >
        <Chat />
      </Moment>

      <Moment
        time="noon"
        come={41}
        go={54}
        side="right"
        from={9 * 60 + 2}
        at={13 * 60 + 10}
        title="Maya watches."
        text="On a phone, at lunch. No app and no account."
      >
        <Phone />
      </Moment>

      <Moment
        time="dusk"
        come={57}
        go={78}
        from={13 * 60 + 10}
        at={18 * 60 + 45}
        title="Everyone answers."
        text="Every comment sits on the second it is about. Pick another poster and see."
        live
      >
        <Posters />
      </Moment>

      <Moment time="night" come={81} from={18 * 60 + 45} at={23 * 60 + 50} title={<LastWords />}>
        <LastNote />
      </Moment>
    </div>
  </section>
);
