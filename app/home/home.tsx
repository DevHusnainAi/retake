import Link from "next/link";
import { preload } from "react-dom";
import { Proof } from "@/app/account-pages/proof";
import { Icon } from "@/app/icons";
import light from "@/app/light/light.module.css";
import { Logo } from "@/app/marks";
import { Face } from "./face";
import { Drift } from "./motion";
import { Turn } from "./turn";
import { Sample } from "./sample";
import { portrait, WALL } from "./sample-data";
import { Unfinished } from "./unfinished";
import css from "./home.module.css";

const LINKS = [
  ["How it works", "#day"],
  ["Try it", "#sample"],
  ["Before and after", "#again"],
  ["Questions", "#questions"],
];

const QUESTIONS = [
  ["Do people need an account to watch?", "No. Anyone with the link can watch, react and comment. They only type a name."],
  ["Who can see my video?", "Only people with the link. Search engines are asked not to list it, and you can turn a link off."],
  ["Where does my recording go?", "It stays in your browser until you press “Get the link”. Then it is uploaded, so others can watch it."],
  ["What do I need to record?", "Chrome or Edge on a computer. There is nothing to install. Watching works on phones too."],
  ["How long can a video be?", "Up to five minutes."],
];

const POSTERS = ["orange", "pink", "green"];

/** What everyone says to each of the posters, in the same order. The visitor picks one. */
const SAID: [string, string, string[]][] = [
  ["Omar", "0:07", ["The orange one. So warm.", "The pink one. No contest.", "The green one. So bold."]],
  ["Priya", "0:12", ["I can read it from across the street.", "Yes, much easier to read the date now.", "Two letters, and I still get it."]],
  ["Jonas", "0:16", ["Can we use the pink one online?", "Can we use the green one online?", "Can we use the orange one online?"]],
];

/** Heights of the voice while recording: any calm row of numbers will do. */
const WAVE = Array.from({ length: 34 }, (_, i) => Math.round(18 + 70 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.6))));

/** When something comes and when it goes, in percent of the way through the day. */
const when = (come: number, go?: number) =>
  ({ "--come": `${come}%`, ...(go && { "--go": `${go}%` }) }) as React.CSSProperties;

const Picture = ({ name }: { name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
  <img src={`/landing/${name}.webp`} width={1440} height={810} alt="" />
);

/** One time of the day: the same clouds in another light. What is in it stands between the far and the near ones. */
const Moment = ({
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
  <article className={css.moment} data-time={time} data-side={side} style={when(come, go)}>
    <div className={css.sky} aria-hidden="true">
      <i className={css.sun} />
      {time === "night" && <i className={css.stars} />}
      <i className={css.far} data-drift="0.008" />
    </div>
    {hero && (
      // The page opens at night. Then the day begins, and this gives way to the morning.
      <div className={`${css.sky} ${css.now}`} data-time="night" aria-hidden="true">
        <i className={css.sun} />
        <i className={css.stars} />
        <i className={css.far} data-drift="0.008" />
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
    <i className={css.near} data-drift="0.022" aria-hidden="true" />
    {hero && <i className={`${css.near} ${css.now}`} data-time="night" data-drift="0.022" aria-hidden="true" />}
  </article>
);

const Person = ({ name }: { name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
  <img src={portrait(name)} width={128} height={128} alt="" />
);

const Note = ({ name, at, text, come }: { name: string; at: string; text: string[]; come?: number }) => (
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

/** Top, right, bottom and left. */
const spot = ([left, top, width]: number[]) => `${top}vh ${100 - left - width}vw auto ${left}vw`;

/** Between the night and the morning: everything that could be a video, flying by. */
const Wall = () => (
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

/** The home page of someone without videos: one video through one day. At the end the sun is the record button. */
export function Home() {
  // What the first screen shows, before everything else. The browser would only find it in the CSS.
  for (const file of ["day/night-near", "day/night-far", "face"]) preload(`/landing/${file}.webp`, { as: "image", fetchPriority: "high" });
  return (
    <div className={`${light.page} ${css.page}`} id="top">
      <Drift />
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
          Record
        </Link>
      </header>

      <main>
        <section className={css.day}>
          <i className={css.lead} />
          <i className={css.run} id="day" />
          <div className={css.pin}>
            <Moment
              time="dawn"
              come={6}
              go={20}
              hero={
                <div className={css.hero}>
                  <h1>Say it once.</h1>
                  <p>Record your screen and yourself. Send one link. Everyone watches when it suits them.</p>
                  <div className={css.buttons}>
                    <Link href="/record" className={css.record}>
                      <i />
                      Record a video
                    </Link>
                    <a href="#sample" className={css.glass}>
                      Try a sample
                    </a>
                  </div>
                  <Unfinished />
                </div>
              }
              from={2 * 60}
              at={9 * 60}
              title="You record."
              text="Your screen, your voice, your face. Two minutes, and you are done."
            >
              <div className={`${css.window} ${css.first}`}>
                <Picture name="show" />
                <Face />
                <div className={css.pill}>
                  <b />
                  <span className={css.clock} />
                  {WAVE.map((height, i) => (
                    <i key={i} style={{ height: `${height}%` }} />
                  ))}
                </div>
              </div>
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
              <div className={css.chat}>
                <div className={css.pill}>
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
                <div>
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
              {/* eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small */}
              <img src="/landing/phone.webp" width={780} height={1560} alt="" className={css.phone} />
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
              <div className={css.window}>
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
            </Moment>

            <Moment
              time="night"
              come={81}
              from={18 * 60 + 45}
              at={23 * 60 + 50}
              title={
                // The moon is the full stop.
                <span className={css.end}>
                  Nobody had a&nbsp;meeting
                  <i />
                </span>
              }
            >
              <div className={css.last}>
                <Note name="Maya" at="0:20" text={["Orange it is. Off to print.", "Pink it is. Off to print.", "Green it is. Off to print."]} />
              </div>
            </Moment>
          </div>
        </section>

        <section className={css.evening}>
          <i className={css.stars} aria-hidden="true" />
          <h2>Go on, press play.</h2>
          <p>This is the real thing. Watch it, react, and leave a comment.</p>
          <Sample />
        </section>

        <section className={`${css.scene} ${css.again}`} data-time="dawn" id="again">
          <div className={css.under}>
          <time>The next morning</time>
          <h2>Changed it? Record it again.</h2>
          <p>The link stays the same. It now shows before and after. Drag the line.</p>
          <Proof />
          </div>
          <i className={css.clouds} data-drift="0.015" aria-hidden="true" />
        </section>

        <section className={`${css.scene} ${css.questions}`} data-time="noon" id="questions" aria-labelledby="asked">
          <div className={css.under}>
          <h2 id="asked">Before you ask.</h2>
          <div>
            {QUESTIONS.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Icon name="open" className="size-4" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          </div>
          <i className={css.clouds} data-drift="0.015" aria-hidden="true" />
        </section>

        <Turn links={LINKS} />
      </main>
    </div>
  );
}

/** Before it is known who is here: the night sky, still empty. */
export const HomeLoading = () => <div className={`${light.page} ${css.page} ${css.waiting}`} />;
