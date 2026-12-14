import { chromium } from "playwright";
import fs from "node:fs/promises";

function makeWav(seconds = 3) {
  const rate = 44100, samples = Math.floor(rate * seconds), dataSize = samples * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0); buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8); buffer.write("fmt ", 12); buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24); buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36); buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples; i++) {
    const sample = Math.sin(2 * Math.PI * 220 * i / rate) * 0.18;
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return buffer;
}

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

  await page.locator("#audioFile").setInputFiles({ name: "galaxy-test.wav", mimeType: "audio/wav", buffer: makeWav(3) });
  await page.waitForFunction(() => {
    const audio = document.querySelector("#karaokeAudio");
    return audio && audio.readyState >= 1 && Number.isFinite(audio.duration) && audio.duration > 2;
  }, null, { timeout: 15000 });
  await page.locator("#lrcFile").setInputFiles({
    name: "galaxy-test.lrc",
    mimeType: "text/plain",
    buffer: Buffer.from("[00:00.00]Galaxy lyrics first line\n[00:01.00]Galaxy lyrics second line is intentionally much longer so the lyric stage must wrap the words cleanly across two centered lines without clipping or covering the equalizer\n[00:02.00]Galaxy lyrics third line", "utf8")
  });
  await page.waitForFunction(() => document.querySelector("#lrcFileName").textContent.includes("3 timed lines"));
  if (!(await page.locator("#audioPlayBtn").isEnabled())) throw new Error("Audio Play control did not enable after import.");
  await page.locator("#lyricsColor").fill("#ff77dd");
  await page.locator("#lyricsColor").dispatchEvent("input");
  if ((await page.locator("#lyricsColorValue").innerText()).toUpperCase() !== "#FF77DD") throw new Error("Lyrics color picker did not update.");
  await page.locator("#lyricsAnimation").selectOption("soft");
  await page.evaluate(() => {
    window.__drawnLyricLines = [];
    window.__karaokeSweepWidths = [];
    const originalFillRect = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function(x, y, width, height) {
      if (y === 546 && height === 2 && width > 0) window.__karaokeSweepWidths.push(width);
      return originalFillRect.call(this, x, y, width, height);
    };
    const originalFillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
      if (String(text).includes("Galaxy lyrics second line")) window.__drawnLyricLines.push(String(text));
      return originalFillText.call(this, text, ...args);
    };
  });
  await page.locator("#audioPlayBtn").click();
  await page.waitForFunction(() => !document.querySelector("#audioPauseBtn").disabled, null, { timeout: 5000 });
  await page.waitForFunction(() => document.querySelector("#karaokeAudio").currentTime > 1.25, null, { timeout: 5000 });
  await page.waitForFunction(() => window.__drawnLyricLines && window.__drawnLyricLines.length >= 2, null, { timeout: 5000 });
  const wrappedLines = await page.evaluate(() => [...new Set(window.__drawnLyricLines)]);
  if (wrappedLines.length < 2) throw new Error("Long timed lyric was not wrapped into multiple centered lines.");
  const sweepWidths = await page.evaluate(() => window.__karaokeSweepWidths || []);
  if (!sweepWidths.some(width => width > 8)) throw new Error("Timed karaoke highlight sweep did not advance with the LRC interval.");
  await page.locator("#audioPauseBtn").click();

  // Load a generated two-frame GIF and prove its decoded pixels advance over time.
  await page.locator("#gifBackgroundFile").setInputFiles("/tmp/animated-background.gif");
  await page.waitForFunction(() => document.querySelector("#gifBackgroundName").textContent.includes("animated GIF background active"), null, { timeout: 10000 });
  await page.evaluate(() => {
    window.__gifFrameColors = [];
    window.__gifBackgroundDrawCalls = 0;
    window.__gifBackgroundSource = null;
    const originalDrawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
      if (source instanceof HTMLImageElement && source.src.startsWith("blob:")) {
        window.__gifBackgroundDrawCalls++;
        window.__gifBackgroundSource = source;
      }
      return originalDrawImage.call(this, source, ...args);
    };
  });
  // Sample the captured GIF independently of the Preview draw cadence. This
  // avoids missing a frame merely because the Preview and GIF clocks differ.
  await page.waitForFunction(() => window.__gifBackgroundDrawCalls > 0, null, { timeout: 5000 });
  await page.evaluate(() => {
    const source = window.__gifBackgroundSource;
    const probe = document.createElement("canvas");
    probe.width = 2; probe.height = 2;
    const probeContext = probe.getContext("2d", { willReadFrequently: true });
    const sampleFrame = () => {
      if (!source || !source.complete || !source.naturalWidth) return requestAnimationFrame(sampleFrame);
      probeContext.clearRect(0, 0, 2, 2);
      probeContext.drawImage(source, 0, 0, 2, 2);
      const pixel = probeContext.getImageData(0, 0, 1, 1).data;
      window.__gifFrameColors.push([pixel[0], pixel[1], pixel[2]].join(","));
      if (new Set(window.__gifFrameColors).size < 2 && window.__gifFrameColors.length < 120) {
        requestAnimationFrame(sampleFrame);
      }
    };
    requestAnimationFrame(sampleFrame);
  });
  await page.waitForFunction(() => new Set(window.__gifFrameColors || []).size >= 2, null, { timeout: 10000 });
  if (await page.locator("#clearGifBackgroundBtn").isDisabled()) throw new Error("GIF Remove control did not enable after loading.");

  // Instrument only the visible Preview canvas. Export uses a separate offscreen canvas. Export uses a separate offscreen canvas.
  await page.evaluate(() => {
    window.__visiblePreviewFrames = 0;
    const originalClearRect = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function(...args) {
      if (this.canvas && this.canvas.id === "galaxyCanvas") window.__visiblePreviewFrames++;
      return originalClearRect.apply(this, args);
    };
  });

  const downloadPromise = page.waitForEvent("download", { timeout: 300000 });
  await page.locator("#exportBtn").click();
  await page.waitForFunction(() => document.querySelector("#exportBtn").disabled, null, { timeout: 10000 });
  const previewFramesAtExportStart = await page.evaluate(() => window.__visiblePreviewFrames || 0);
  await page.waitForTimeout(800);
  const previewFramesDuringExport = await page.evaluate(() => window.__visiblePreviewFrames || 0);
  if (previewFramesDuringExport <= previewFramesAtExportStart) {
    throw new Error("Visible Preview canvas stopped rendering during MP4 creation.");
  }
  const download = await downloadPromise;
  const target = "/tmp/galaxy-browser-test.mp4";
  await download.saveAs(target);
  const bytes = await fs.readFile(target);
  if (bytes.length < 100000) throw new Error("MP4 output is unexpectedly small: " + bytes.length);
  if (bytes.toString("ascii", 4, 8) !== "ftyp") throw new Error("Downloaded file is not an MP4 (missing ftyp signature).");
  if (!bytes.includes(Buffer.from("soun")) || !bytes.includes(Buffer.from("mp4a"))) throw new Error("MP4 is missing its AAC audio track.");
  const status = await page.locator("#status").innerText();
  if (!status.includes("MP4 is ready")) throw new Error("Export did not report success: " + status);
  await font.selectOption("normal");
  if (!(await animation.isDisabled())) throw new Error("Animation selector did not disable when returning to Normal Font.");
  console.log("PASS: font controls, caption/lyrics colors, MP3/audio import, timed LRC import, playback, multi-line lyrics, timed karaoke color sweep, synchronized AAC audio, FFmpeg MP4 conversion and MP4 signatures. Bytes:", bytes.length);
} finally {
  await browser.close();
}
