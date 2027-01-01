import { Person, Picture } from "./pictures";
import css from "./video-card.module.css";

/** A video of the sample: its picture, who sends it, its title and how long it is. */
export const VideoCard = ({
  file,
  title,
  name,
  length,
  ...figure
}: { file: string; title: string; name: string; length: string } & React.ComponentProps<"figure">) => (
  <figure {...figure} className={`${css.card} ${figure.className ?? ""}`}>
    <Picture name={`wall/${file}`} />
    <figcaption>
      <Person name={name} /> {title}
      <em>{length}</em>
    </figcaption>
  </figure>
);
