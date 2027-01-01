import { Logo } from "@/app/marks";
import { Picture } from "./picture";
import { RecordParts } from "./record-parts";
import { Card, Reveal } from "./reveal";
import { ShareCard } from "./share-card";
import styles from "./home.module.css";

// The sections of the home page that only show something.

const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <Reveal className={styles.head}>
    <h2>{title}</h2>
    {children && <p>{children}</p>}
  </Reveal>
);

/** What a card is about: a small label with a sign in its own color, a title and a sentence. */
function Words({
  label,
  color,
  sign,
  title,
  children,
}: {
  label: string;
  color: string;
  sign: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <span className={styles.label}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {sign}
        </svg>
        {label}
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
    </>
  );
}

export const Features = () => (
  <section id="features" className={styles.column}>
    <Head title="From “it’s broken” to “see for yourself.”">
      One link follows the bug from the first recording to the last.
    </Head>
    <div className={styles.stack}>
      <Card as="article">
        <div className={styles.text}>
          <Words
            label="Record"
            color="#ff8a80"
            sign={
              <>
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="3.5" fill="#ff8a80" />
              </>
            }
            title="Mark the steps as you go."
          >
            Every recording is a list of steps, so the next person can repeat exactly what you did.
          </Words>
        </div>
        <RecordParts />
      </Card>
      <ShareCard>
        <Words
          label="Share"
          color="#8fabff"
          sign={
            <path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1" />
          }
          title="The developer just opens the link."
        >
          No account needed. They watch the bug on a phone or a computer, and press one button when the fix is live.
        </Words>
      </ShareCard>
      <div className={styles.two}>
        <Card as="article">
          <div className={styles.text}>
            <Words
              label="Needs you"
              color="#f5a524"
              sign={
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v6M12 16.500v.1" />
                </>
              }
              title="Your turn comes first"
            >
              Bugs waiting for your retake or your answer sit at the top.
            </Words>
          </div>
          <div className={`${styles.crop} ${styles.needs}`}>
            <Picture name="needs" size={[1500, 520]} alt="Two bugs that need an answer" />
          </div>
        </Card>
        <Card as="article">
          <div className={styles.text}>
            <Words
              label="Replies"
              color="#7ddba3"
              sign={<path d="M4 5h16v11H10l-5 4v-4H4z" />}
              title="Talk about the exact moment"
            >
              A reply remembers where in the video you were when you wrote it.
            </Words>
          </div>
          <div className={`${styles.crop} ${styles.replies}`}>
            <Picture
              name="replies"
              size={[1080, 620]}
              alt="Replies in the story of a bug, each with its time in the video"
            />
          </div>
        </Card>
        <Card as="article">
          <div className={styles.text}>
            <Words
              label="Steps"
              color="#c4a1ff"
              sign={<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1" />}
              title="Steps anyone can repeat"
            >
              Each one has a name and a time. Move it or remove it before you save.
            </Words>
          </div>
          <div className={`${styles.crop} ${styles.steps}`}>
            <Picture name="steps" size={[560, 520]} alt="Three named steps with their times" />
          </div>
        </Card>
        <Card as="article">
          <div className={styles.text}>
            <Words
              label="Result"
              color="#8fabff"
              sign={
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="m8 12.500 2.700 2.700L16 9.500" />
                </>
              }
              title="You decide when it’s fixed"
            >
              Still broken? The bug stays open, and the failed retake stays in its story.
            </Words>
          </div>
          <div className={`${styles.crop} ${styles.result}`}>
            <Picture name="ask" size={[960, 150]} alt="Is it fixed? Fixed or Still broken" />
            <Picture name="said" size={[746, 116]} alt="Fixed, with a link to copy" />
          </div>
        </Card>
      </div>
    </div>
  </section>
);

const ROWS = [
  ["Showing the bug", "A video with named steps", "A video"],
  ["Knowing it’s fixed", "A second recording of the same steps", "Someone says so"],
  ["Comparing", "Side by side, matched by step", "Two tabs and a guess"],
  ["If the fix didn’t work", "The bug stays open, with the failed try saved", "A new video and a new thread"],
  ["Finding it later", "One link with the whole story", "Search the chat"],
];

export const Compare = () => (
  <section id="compare" className={styles.column}>
    <Head title="One recording, or a Retake?">
      A screen recording is great for showing a problem. Here’s what it leaves to you.
    </Head>
    <Card>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">What you need</span>
            </th>
            <th scope="col" className={styles.us}>
              <span>
                <Logo />
                Retake
              </span>
            </th>
            <th scope="col">One screen recording</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([need, retake, other]) => (
            <tr key={need}>
              <th scope="row">{need}</th>
              <td className={styles.us}>
                <span className={styles.check} aria-hidden="true">
                  ✓
                </span>
                {retake}
              </td>
              <td>{other}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  </section>
);

const FACTS = [
  ["Record on", "A computer, in Chrome"],
  ["Watch on", "A phone or a computer"],
  ["Length", "Up to 5 minutes"],
  ["Uploaded", "Only when you save"],
  ["Account", "Not needed to record or watch"],
  ["Replies", "Need a sign-in"],
];

export const Facts = () => (
  <section className={styles.column}>
    <Head title="Your recordings stay yours.">
      Videos are kept in private storage. A share link can’t be guessed, and you can turn it off at any time.
    </Head>
    <Card as="dl" className={styles.list}>
      {FACTS.map(([name, fact]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{fact}</dd>
        </div>
      ))}
    </Card>
  </section>
);

const QUESTIONS = [
  [
    "Do I need an account?",
    "No. Record, save and share without one. Add an email later if you want your bugs on another device.",
  ],
  [
    "Who records the retake?",
    "Usually whoever reported the bug, because they know what it looked like. The developer only has to press “I fixed it”.",
  ],
  [
    "What if the retake is slower than the first recording?",
    "That’s fine. The faster side waits at each step, and neither video is sped up or slowed down.",
  ],
  [
    "What if the bug is still there?",
    "Press Still broken. The bug stays open, and you can record another retake after the next fix.",
  ],
  [
    "Does it work if an AI wrote the fix?",
    "Yes. Whoever fixes it, a person or an AI, the bug stays open until a retake shows it works.",
  ],
  [
    "What if I close the tab while recording?",
    "The recording is saved in your browser as you go, so it’s there as a draft when you come back.",
  ],
];

export const Questions = () => (
  <section id="questions" className={styles.questions}>
    <Head title="Questions, answered." />
    <div>
      {QUESTIONS.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  </section>
);
