import type { Metadata, Viewport } from "next";
import { Anybody, Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";

/** For the few big words. See --font-wide. */
const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
});

/** For everything else. Made to be easy to read: I, l and 1, and O and 0, all look different. */
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Retake",
  description: "Record a bug, record it again after the fix, and watch both side by side.",
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#111112" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anybody.variable} ${atkinson.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
