// Shared by the browser checks. Start the app first (npx next dev -p 3101), then
// run one file at a time: node e2e/accuracy.mjs
import { chromium } from "playwright-core";

export const BASE = process.env.BASE_URL ?? "http://localhost:3101";
export const SHOTS = process.env.SHOTS ?? "/tmp/shots";

export async function launch({ args = [], permissions = ["microphone", "camera"] } = {}) {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", ...args],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  page.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text().slice(0, 300)));
  return { browser, context, page };
}

/** Shares a canvas instead of a screen. It shows performance.now() as 16 black or white blocks. */
export const clockScreen = (context, width = 1280, height = 720) =>
  context.addInitScript(
    ([w, h]) => {
      if (!navigator.mediaDevices) return; // about:blank
      navigator.mediaDevices.getDisplayMedia = async () => {
        const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
        const ctx = canvas.getContext("2d");
        const draw = () => {
          const ticks = Math.floor(performance.now() / 10) & 0xffff; // 10 ms each
          ctx.fillStyle = "#789";
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 16; i++) {
            ctx.fillStyle = (ticks >> i) & 1 ? "#fff" : "#000";
            ctx.fillRect((i * w) / 16, h / 4, w / 16, h / 4);
          }
          ctx.fillStyle = "#fff";
          ctx.font = `${h / 8}px sans-serif`;
          ctx.fillText((performance.now() / 1000).toFixed(2), w / 3, h * 0.75);
        };
        draw();
        let timer = window.__still ? 0 : setInterval(draw, 1000 / 30);
        const stream = canvas.captureStream(30);
        window.__screen = { stream, freeze: () => clearInterval(timer), run: () => (timer = setInterval(draw, 1000 / 30)) };
        return stream;
      };
      window.__marks = [];
      addEventListener(
        "click",
        (e) => {
          if (e.target.closest?.("button")?.textContent.startsWith("Mark")) {
            window.__marks.push(performance.now() / 1000);
          }
        },
        true,
      );
    },
    [width, height],
  );

/** Reads the clock blocks out of a video in the page, at each of these times. */
export const readClock = (page, src, times) =>
  page.evaluate(
    async ([src, times]) => {
      const video = Object.assign(document.createElement("video"), { src, muted: true, preload: "auto" });
      await new Promise((ok, bad) => {
        video.onloadeddata = ok;
        video.onerror = () => bad(new Error(video.error?.message));
      });
      const canvas = Object.assign(document.createElement("canvas"), {
        width: video.videoWidth,
        height: video.videoHeight,
      });
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const out = [];
      for (const t of times) {
        await new Promise((ok) => {
          video.onseeked = ok;
          video.currentTime = t;
        });
        ctx.drawImage(video, 0, 0);
        let ticks = 0;
        for (let i = 0; i < 16; i++) {
          const x = ((i + 0.5) * canvas.width) / 16;
          const [r] = ctx.getImageData(x, canvas.height * 0.375, 1, 1).data;
          if (r > 127) ticks |= 1 << i;
        }
        out.push(ticks / 100);
      }
      return { clock: out, duration: video.duration, width: video.videoWidth, height: video.videoHeight };
    },
    [src, times],
  );

/** All rows of one store in the app's own database. */
export const dbAll = (page, store) =>
  page.evaluate(
    (store) =>
      new Promise((ok, bad) => {
        const open = indexedDB.open("retake");
        open.onerror = () => bad(open.error);
        open.onsuccess = () => {
          const req = open.result.transaction(store).objectStore(store).getAll();
          req.onsuccess = () => {
            open.result.close();
            ok(req.result.map((r) => (r instanceof Blob ? r.size : { ...r, blob: undefined, size: r.blob?.size })));
          };
        };
      }),
    store,
  );

/** An object URL for a saved recording, and its bytes when `bytes` is set. */
export const recordingUrl = (page, id) =>
  page.evaluate(
    (id) =>
      new Promise((ok) => {
        const open = indexedDB.open("retake");
        open.onsuccess = () => {
          const req = open.result.transaction("recordings").objectStore("recordings").get(id);
          req.onsuccess = () => {
            open.result.close();
            ok(URL.createObjectURL(req.result.blob));
          };
        };
      }),
    id,
  );

export async function saveFile(page, url, path) {
  const wait = page.waitForEvent("download");
  await page.evaluate((url) => {
    Object.assign(document.createElement("a"), { href: url, download: "x.mp4" }).click();
  }, url);
  await (await wait).saveAs(path);
}

export const button = (page, name) => page.getByRole("button", { name });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function begin(page, path = "/record") {
  await page.goto(BASE + path);
  await sleep(1200);
  await button(page, "Choose a screen and record").click();
  await button(page, "Stop").waitFor({ timeout: 15000 });
}
