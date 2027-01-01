import Link from "next/link";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";

export default function NotFound() {
  return (
    <LightPage time="noon">
      <main className={light.message}>
        <h1>There is no page here</h1>
        <p>Check the address for a typo.</p>
        <Link href="/" className={light.solid}>
          Go to the home page
        </Link>
      </main>
    </LightPage>
  );
}
