import Link from "next/link";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";

/** The same for unknown links and links that were turned off, on purpose. */
export default function LinkNotFound() {
  return (
    <LightPage time="noon">
      <main className={light.message}>
        <h1>This link does not open a video</h1>
        <p>Check that you have the whole link, or ask the person who sent it for a new one.</p>
        <Link href="/" className={light.solid}>
          What is Retake?
        </Link>
      </main>
    </LightPage>
  );
}
