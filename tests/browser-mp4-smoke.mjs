import { chromium } from "playwright";
import fs from "node:fs/promises";

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
page.on("pageerror", error => console.error("PAGE ERROR:", error.message));
try {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle", timeout: 60000 });
  const font = page.locator("#fontStyle");
  const animation = page.locator("#fontAnimation");
  if (!(await animation.isDisabled())) throw new Error("Animation selector should be disabled for Normal Font.");
  await font.selectOption("graffiti");
  if (await animation.isDisabled()) throw new Error("Animation selector did not enable for Graffiti Font.");
  await animation.selectOption("bounce");
  await page.locator("#caption").fill("GALAXY TEST");
  await page.locator("#captionColor").fill("#00ffcc");
  await page.locator("#captionColor").dispatchEvent("input");
  if ((await page.locator("#captionColorValue").innerText()).toUpperCase() !== "#00FFCC") throw new Error("Caption color UI did not update.");
  await animation.selectOption("neon");
  await animation.selectOption("none");
  await animation.selectOption("bounce");
  const downloadPromise = page.waitForEvent("download", { timeout: 300000 });
  await page.locator("#exportBtn").click();
  const download = await downloadPromise;
  const target = "/tmp/galaxy-browser-test.mp4";
  await download.saveAs(target);
  const bytes = await fs.readFile(target);
  if (bytes.length < 100000) throw new Error("MP4 output is unexpectedly small: " + bytes.length);
  if (bytes.toString("ascii", 4, 8) !== "ftyp") throw new Error("Downloaded file is not an MP4 (missing ftyp signature).");
  const status = await page.locator("#status").innerText();
  if (!status.includes("MP4 is ready")) throw new Error("Export did not report success: " + status);
  await font.selectOption("normal");
  if (!(await animation.isDisabled())) throw new Error("Animation selector did not disable when returning to Normal Font.");
  console.log("PASS: font toggle, animation options, color control, 15-second recording, FFmpeg conversion, MP4 download and ftyp signature. Bytes:", bytes.length);
} finally {
  await browser.close();
}
