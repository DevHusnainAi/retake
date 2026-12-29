import type { Metadata } from "next";
import { Anybody } from "next/font/google";
import "./globals.css";

const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "Retake",
  description: "Record a bug, record it again after the fix, and watch both side by side.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anybody.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
