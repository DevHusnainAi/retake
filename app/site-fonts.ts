import localFont from "next/font/local";

// The fonts of the whole app: layout.tsx sets them, globals.css gives them their jobs.

export const mono = localFont({ src: "./fonts/geist-mono.woff2", weight: "400", variable: "--font-site-mono" });

export const geist = localFont({ src: "./fonts/geist.woff2", weight: "100 900", variable: "--font-geist" });

export const siteFonts = [mono, geist].map((font) => font.variable).join(" ");
