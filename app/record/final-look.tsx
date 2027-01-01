import { camCorner } from "./cam-corner";
import css from "./final-look.module.css";
import { StreamVideo } from "./stream-video";

/** The finished video in small: a drawn screen, because theirs is chosen later, with their real camera in its corner. */
export const FinalLook = ({ cam }: { cam: MediaStream | null }) => (
  <figure className={css.look}>
    <div className={css.screen} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      {/* Not turned around like the big one: people see you the right way. */}
      {cam && <StreamVideo stream={cam} style={camCorner()} />}
    </div>
    <figcaption>{cam ? "Your video: your screen, with you in the corner" : "Your video: only your screen"}</figcaption>
  </figure>
);
