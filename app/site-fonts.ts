import localFont from "next/font/local";

// The fonts of the landing page and the account pages. The app itself uses Geist, see layout.tsx.

export const serif = localFont({ src: "./fonts/instrument-serif.woff2", weight: "400", variable: "--font-serif" });
export const sans = localFont({ src: "./fonts/dm-sans.woff2", weight: "400 700", variable: "--font-dm" });
export const mono = localFont({ src: "./fonts/geist-mono.woff2", weight: "400", variable: "--font-site-mono" });
export const wide = localFont({
  src: "./fonts/anybody.woff2",
  weight: "750",
  variable: "--font-site-wide",
  declarations: [{ prop: "font-stretch", value: "130%" }],
});

export const siteFonts = [serif, sans, mono, wide].map((font) => font.variable).join(" ");
