import { Icon } from "@/app/icons";
import css from "./home.module.css";

const SAID = [
  ["Omar", "What happened on the 9th?", "0:07"],
  ["Jonas", "Friends beat ads!", "0:12"],
  ["Maya", "Put this in the Monday email?", "0:19"],
];

const Still = ({ of, className }: { of: string; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
  <img src={`/landing/${of}.webp`} width={1440} height={810} loading="lazy" alt="" className={className} />
);

/** Four scenes on one stage that stays put. Scrolling plays them, like dragging a video. Only CSS moves it. */
export function Acts() {
  return (
    <section className={css.acts} id="how" aria-label="How it works">
      <div className={css.pin}>
        <article className={css.act}>
          <h2 className={css.word}>Record.</h2>
          <div className={`${css.prop} ${css.taking}`} aria-hidden="true">
            <div className={css.screen}>
              <Still of="poster" />
              <svg viewBox="0 0 24 24" className={css.arrow}>
                <path d="M4 2l15 11.5-6.6.9L9 21z" fill="#17080c" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
            </div>
            <div className={css.meter}>
              <i />
              <time />
              <u>
                {Array.from({ length: 44 }, (_, i) => (
                  <s key={i} style={{ height: `${Math.round(12 + 80 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.43)))}%` }} />
                ))}
              </u>
            </div>
          </div>
          <p>Your screen, your voice, your face. Nothing to install.</p>
        </article>

        <article className={css.act}>
          <h2 className={css.word}>Send.</h2>
          <div className={`${css.prop} ${css.sending}`} aria-hidden="true">
            <header>
              <b>M</b> Maya
            </header>
            <span>Which poster are we going with?</span>
            <em>Easier to show you:</em>
            <div>
              <Still of="show" />
              <strong>Posters, round 2</strong>
              <small>Watch the video and leave a comment.</small>
            </div>
            <u>
              <Icon name="check" className="size-5" /> Link copied
            </u>
          </div>
          <p>One press and the link is copied. Paste it anywhere.</p>
        </article>

        <article className={css.act}>
          <h2 className={css.word}>Talk.</h2>
          <div className={`${css.prop} ${css.talking}`}>
            <div className={css.screen} aria-hidden="true">
              <Still of="sample" />
              <Still of="sample-2" />
              <Still of="sample-3" />
            </div>
            <div className={css.track} aria-hidden="true">
              <i />
            </div>
            <ul>
              {SAID.map(([name, text, time]) => (
                <li key={name}>
                  <b aria-hidden="true">{name[0]}</b>
                  <span>
                    <small>
                      {name} <time>{time}</time>
                    </small>
                    {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p>Every comment sits on the exact second it is about.</p>
        </article>

        <article className={css.act}>
          <h2 className={css.word}>Retake.</h2>
          <div className={`${css.prop} ${css.fixing}`} aria-hidden="true">
            <div className={css.screen}>
              <Still of="before-page" />
              <Still of="after-page" />
            </div>
            <i />
            <span>Before</span>
            <span>After</span>
          </div>
          <p>Something was broken? Record it again, and the link shows before and after.</p>
        </article>
      </div>
    </section>
  );
}
