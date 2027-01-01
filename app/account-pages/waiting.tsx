import { WALL } from "@/app/home/sample-data";
import { VideoCard } from "@/app/home/video-card";
import styles from "./waiting.module.css";

/** Three videos of the sample on the home page, in the clouds beside the form. Only a picture, and it says so. */
export const Waiting = () => (
  <div className={styles.waiting} aria-hidden="true">
    {["cabin", "app", "map"].map((wanted) => {
      const [file, title, name, length] = WALL.find(([file]) => file === wanted)!;
      return <VideoCard key={file} {...{ file, title, name, length }} className={styles.card} />;
    })}
  </div>
);
