import { preload } from "react-dom";
import light from "@/app/light/light.module.css";
import { Again } from "./again";
import { Bar } from "./bar";
import { Day } from "./day";
import { Evening } from "./evening";
import css from "./home.module.css";
import { Drift } from "./motion";
import { Questions } from "./questions";
import { Turn } from "./turn";

const LINKS = [
  ["How it works", "#day"],
  ["Try it", "#sample"],
  ["Before and after", "#again"],
  ["Questions", "#questions"],
];

/** The home page of someone without videos: one video through one day. At the end the sun is the record button. */
export function Home() {
  // What the first screen shows, before everything else. The browser would only find it in the CSS.
  for (const file of ["day/night-near", "day/night-far", "face"]) preload(`/landing/${file}.webp`, { as: "image", fetchPriority: "high" });
  return (
    <div className={`${light.page} ${css.page}`} id="top">
      <Drift />
      <Bar links={LINKS} />
      <main>
        <Day />
        <Evening />
        <Again />
        <Questions />
        <Turn links={LINKS} />
      </main>
    </div>
  );
}

/** Before it is known who is here: the night sky, still empty. */
export const HomeLoading = () => <div className={`${light.page} ${css.page} ${css.waiting}`} />;
