import { WALL } from "@/app/home/sample-data";
import { VideoCard } from "@/app/home/video-card";
import styles from "./waiting.module.css";

/** Three videos of the sample on the home page, in the clouds beside the form. Only pictures, and each says that it is a sample. */
export const Waiting = () => (
  <div className={styles.waiting} aria-hidden="true">
    {["cabin", "pack", "map"].map((wanted) => {
      const [file, title, name] = WALL.find(([file]) => file === wanted)!;
      return <VideoCard key={file} {...{ file, title, name }} length="Sample" className={styles.card} />;
    })}
  </div>
);
