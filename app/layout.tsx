import type { Metadata, Viewport } from "next";
import { Anybody, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

/** For the logo and the big words of the home page. See --font-wide. */
const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
});

/** For everything else. */
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

/** For times, dates and counts. */
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Retake",
  description: "Record a bug, record it again after the fix, and watch both side by side.",
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#070709" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anybody.variable} ${geist.variable} ${geistMono.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
