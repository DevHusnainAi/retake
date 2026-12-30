import { RecordLink } from "../record-link";
import { Clip } from "./clip";
import styles from "./sections.module.css";

/** Below the example: the three moments of a bug, filmed in the real app by demo/shop/clips.mjs. */
export function Sections() {
  return (
    <div className={styles.sections}>
      <section className={styles.record}>
        <div>
          <h2 className={`wide ${styles.heading}`}>Record it once. Mark each step.</h2>
          <p className={styles.text}>
            Choose a screen, do what breaks, and press “Mark step” as you go. The mug shop here is our
            example: its discount code turns the total into $NaN.
          </p>
        </div>
        <Clip
          name="record"
          width={1280}
          height={840}
          label="The mug shop example is recorded. A step is marked, the code MUG20 is typed, Apply is pressed, and the total becomes $NaN."
        />
      </section>

      <section className={styles.fix}>
        <div>
          <h2 className={`wide ${styles.big}`}>One link for whoever fixes it.</h2>
          <p className={styles.text}>
            They see every step without an account, and press “I fixed it” when the fix is live. You can
            turn the link off at any time.
          </p>
        </div>
        <Clip
          name="fix"
          width={640}
          height={1148}
          label="On a phone, the developer opens the link, watches the bug and presses I fixed it. The bug changes from Open to Fix is in."
        />
      </section>

      <section className={styles.check}>
        <h2 className={`wide ${styles.heading}`}>Do the same steps again. Then you decide.</h2>
        <Clip
          name="check"
          width={1280}
          height={650}
          label="Before and After play side by side, step by step: $NaN on the left, $28.80 on the right. Fixed is pressed and the bug is marked as fixed."
        />
        <p className={styles.text}>
          Retake lines up both videos at every step. The bug stays open until you press “Fixed”.
        </p>
      </section>

      <section className={styles.end}>
        <h2 className={`wide ${styles.big}`}>
          <span className="block">Loom shows the problem.</span> Retake proves it’s fixed.
        </h2>
        <RecordLink />
      </section>
    </div>
  );
}
