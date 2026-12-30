import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

// What every preview picture shares. Slack shows them about 360 px wide, so nothing here is small.
// They are drawn without a browser: only flexbox, and no classes or variables from globals.css.

export const size = { width: 1200, height: 630 };

/** The same values as in globals.css. */
export const COLOR = {
  background: "#111112",
  soft: "#1c1c1e",
  ink: "#f2f1ef",
  muted: "#a8a7a5",
  track: "#48484c",
  accent: "#2b5bff",
};

const [text, wide, icon] = await Promise.all([
  readFile(join(process.cwd(), "assets/atkinson-semibold.ttf")),
  readFile(join(process.cwd(), "assets/anybody-logo.ttf")),
  readFile(join(process.cwd(), "app/icon.svg"), "base64"),
]);

export function Logo({ height }: { height: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: height * 0.3, fontFamily: "Wide", fontSize: height * 0.75 }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- there is no browser here */}
      <img src={`data:image/svg+xml;base64,${icon}`} width={height} height={height} alt="" />
      Retake
    </div>
  );
}

/** Drawn to the end before it is sent, so a failure is thrown here and not in the middle of the answer. */
export async function drawPreview(children: ReactNode, headers?: Record<string, string>) {
  const image = new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "34px 40px 40px",
        background: COLOR.background,
        color: COLOR.ink,
        fontFamily: "Text",
      }}
    >
      {children}
    </div>,
    {
      ...size,
      headers,
      fonts: [
        { name: "Text", data: text, weight: 600 },
        { name: "Wide", data: wide, weight: 800 },
      ],
    },
  );
  return new Response(await image.arrayBuffer(), { headers: image.headers });
}
