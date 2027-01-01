import css from "./moment.module.css";
import sky from "./sky.module.css";

/** When something comes and when it goes, in percent of the way through the day. */
export const when = (come: number, go?: number) =>
  ({ "--come": `${come}%`, ...(go && { "--go": `${go}%` }) }) as React.CSSProperties;

/** One time of the day: the same clouds in another light. What is in it stands between the far and the near ones. */
export const Moment = ({
  time,
  come,
  go,
  hero,
  side,
  from,
  at,
  title,
  text,
  live,
  children,
}: {
  time: "dawn" | "noon" | "dusk" | "night";
  come: number;
  /** Missing for the last one, which stays. */
  go?: number;
  hero?: React.ReactNode;
  /** Where the words are, on a wide window. In the middle without it. */
  side?: "left" | "right";
  /** The clock runs from here to `at`, in minutes of the day. */
  from: number;
  at: number;
  title: React.ReactNode;
  text?: string;
  /** There is something to press in it. */
  live?: boolean;
  children: React.ReactNode;
}) => (
  <article className={`${sky.air} ${css.moment}`} data-time={time} data-side={side} style={when(come, go)}>
    <div className={`${sky.sky} ${css.sky}`} aria-hidden="true">
      {/* At night the moon is in the words. */}
      {time === "night" ? <i className={sky.stars} /> : <i className={css.sun} />}
      <i className={`${sky.far} ${css.far}`} data-drift="0.008" />
    </div>
    {hero && (
      // The page opens at night. Then the day begins, and this gives way to the morning.
      <div className={`${sky.sky} ${css.sky} ${css.now}`} data-time="night" aria-hidden="true">
        <i className={css.sun} />
        <i className={sky.stars} />
        <i className={`${sky.far} ${css.far}`} data-drift="0.008" />
      </div>
    )}
    <div className={css.words}>
      {hero}
      <div className={css.say}>
        <time style={{ "--from": from, "--now": at } as React.CSSProperties}>
          <span className="sr-only">{`${Math.floor(at / 60)}:${String(at % 60).padStart(2, "0")}`}</span>
        </time>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
    </div>
    <div className={css.thing} aria-hidden={!live}>
      {children}
    </div>
    <i className={`${sky.near} ${css.near}`} data-drift="0.022" aria-hidden="true" />
    {hero && <i className={`${sky.near} ${css.near} ${css.now}`} data-time="night" data-drift="0.022" aria-hidden="true" />}
  </article>
);
