import type { Metadata, Viewport } from "next";
import { SET_SKY } from "@/lib/sky";
import "./globals.css";
import { Sky } from "./light/sky";
import { siteFonts } from "./site-fonts";
import { Visits } from "./visits";

export const metadata: Metadata = {
  title: "Retake",
  description: "Record your screen and yourself, then send one link.",
};

export const viewport: Viewport = { colorScheme: "light", themeColor: "#e9edf4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The home page scrolls smoothly to its sections. Going to another page does not.
      data-scroll-behavior="smooth"
      className={`${siteFonts} antialiased`}
      // The script below adds the time of the day, which the server does not know.
      suppressHydrationWarning
    >
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: SET_SKY }} />
        <Sky />
        <Visits />
        {children}
      </body>
    </html>
  );
}
