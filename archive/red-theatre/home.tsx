import Link from "next/link";
import light from "@/app/light/light.module.css";
import { Logo } from "@/app/marks";
import { Acts } from "./acts";
import { Follow } from "./follow";
import { Sample } from "./sample";
import { Unfinished } from "./unfinished";
import { Yourself } from "./yourself";
import css from "./home.module.css";

const QUESTIONS = [
  ["Do people need an account to watch?", "No. Anyone with the link can watch, react and comment. They only type a name."],
  ["Who can see my video?", "Only people with the link. Search engines are asked not to list it, and you can turn a link off."],
  ["What is a retake?", "The same thing, recorded again after a fix. Your link then plays before and after side by side, so nobody has to take your word for it."],
  ["Where does my recording go?", "It stays in your browser until you press “Get the link”. Then it is uploaded, so others can watch it."],
  ["What do I need to record?", "Chrome or Edge on a computer. There is nothing to install. Watching works on phones too."],
  ["How long can a video be?", "Up to five minutes."],
];

const LINKS = [
  ["How it works", "#how"],
  ["Your camera", "#camera"],
  ["Questions", "#questions"],
];

/** The home page of someone without videos: a stage. The drapes open at the top and close at the end. */
export function Home() {
  return (
    <div className={`${light.page} ${css.home}`}>
      <header className={css.bar}>
        <a href="#top" className={css.logo}>
          <Logo />
          Retake
        </a>
        <nav aria-label="This page">
          {LINKS.map(([label, to]) => (
            <a key={to} href={to}>
              {label}
            </a>
          ))}
        </nav>
        <Link href="/sign-in">Sign in</Link>
        <Link href="/record" className={css.white}>
          Record<span className={light.wideOnly}>&nbsp;a video</span>
        </Link>
      </header>

      <main>
        <section className={css.opening}>
          <div className={css.scene} aria-hidden="true">
            <i className={css.far} />
            <i className={css.far} />
            <i className={css.near} />
            <i className={css.near} />
            <i className={css.shut} />
            <i className={css.shut} />
            <b className={css.beam} />
            <Follow />
          </div>
          <div className={css.boards} aria-hidden="true" />
          <Unfinished />
          <div className={css.hero}>
            <h1>
              Show it. <span>Don’t type it.</span>
            </h1>
            <p>Record your screen and yourself, then send one link. People comment on the exact second they mean.</p>
            <div className={css.buttons}>
              <Link href="/record" className={css.record}>
                <i />
                Record a video
              </Link>
              <a href="#sample" className={css.glass}>
                Watch a sample
              </a>
            </div>
          </div>
          <Sample />
        </section>

        <Acts />

        <Yourself />

        <section className={css.phoneScene}>
          <div>
            <h2>
              They just <span>press play.</span>
            </h2>
            <p>No app and no account, on any phone.</p>
          </div>
          <div className={css.phones}>
            {/* eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small */}
            <img src="/landing/phone.webp" width={780} height={1560} loading="lazy" alt="A Retake video on a phone, with its comments below" />
          </div>
        </section>

        <section className={css.questions} id="questions" aria-labelledby="asked">
          <h2 id="asked">
            Good <span>to know.</span>
          </h2>
          <div>
            {QUESTIONS.map(([question, answer]) => (
              <details key={question} name="questions">
                <summary>
                  {question}
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={css.closing}>
          <div className={css.curtain}>
            <div className={css.scene} aria-hidden="true">
              <i className={css.shut} />
              <i className={css.shut} />
            </div>
            <div className={css.hand} aria-hidden="true">
              {["code", "flow", "after-page", "poster", "sample"].map((name) => (
                // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
                <img key={name} src={`/landing/${name}.webp`} width={1440} height={810} loading="lazy" alt="" />
              ))}
            </div>
            <h2 className={css.word}>Your turn.</h2>
            <p>You choose what to share before anything is recorded.</p>
            <Link href="/record" className={`${css.white} ${css.go}`}>
              <i />
              Record a video
            </Link>
          </div>
        </section>
      </main>

      <footer className={css.foot}>
        <a href="#top" className={css.logo}>
          <Logo />
          Retake
        </a>
        <nav aria-label="Retake">
          {LINKS.map(([label, to]) => (
            <a key={to} href={to}>
              {label}
            </a>
          ))}
          <a href="#sample">Watch a sample</a>
        </nav>
        <Link href="/sign-in">Sign in</Link>
      </footer>
    </div>
  );
}

export const HomeLoading = () => <div className={`${light.page} ${css.home}`} />;
