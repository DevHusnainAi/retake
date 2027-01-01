import type { Metadata } from "next";
import { Home } from "./home";

/** Also for "/", which shows the same page. That is its address. */
export const metadata: Metadata = {
  title: "Retake: say it once",
  description: "Record your screen and yourself, then send one link. People comment on the exact second they mean.",
  alternates: { canonical: "/" },
};

/** Made once, at the build: proxy.ts gives it to everyone who comes to "/" without a session. */
export default Home;
