import Link from "next/link";
import { Icon } from "@/app/icons";
import css from "@/app/r/[token]/watch.module.css";

/** The way back to the library, in the top bar. Only for someone who has videos there. */
export const YourVideos = () => (
  <Link href="/" className={css.yours}>
    <Icon name="videos" className="size-5" />
    <span>Your videos</span>
  </Link>
);
