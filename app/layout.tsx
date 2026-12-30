import type { Metadata, Viewport } from "next";
import "./globals.css";
import { siteFonts } from "./site-fonts";

export const metadata: Metadata = {
  title: "Retake",
  description: "Record a bug, record it again after the fix, and watch both side by side.",
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#111112" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The home page scrolls smoothly to its sections. Going to another page does not.
      data-scroll-behavior="smooth"
      className={`${siteFonts} antialiased`}
    >
      <body className="font-sans">{children}</body>
    </html>
  );
}
