(() => {
  "use strict";

  const canvas = document.getElementById("galaxyCanvas");
  const backgroundVideo = document.getElementById("backgroundVideo");
  const backgroundVideoFile = document.getElementById("backgroundVideoFile");
  const backgroundVideoName = document.getElementById("backgroundVideoName");
  const backgroundVideoStatus = document.getElementById("backgroundVideoStatus");
  const useDefaultBackground = document.getElementById("useDefaultBackground");
  const DEFAULT_BACKGROUND_URL = "assets/AUTUMN_TREE_LOVE_NOTES_Toyang_5_Realistic_Leaves.mp4";
  let backgroundObjectUrl = null;
  let backgroundMode = "default";
  let backgroundVideoFailed = false;
  const ctx = canvas.getContext("2d");
  const pauseBtn = document.getElementById("pauseBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const exportBtn = document.getElementById("exportBtn");
  const status = document.getElementById("status");
  const progressBar = document.getElementById("progressBar");
  const captionPreset = document.getElementById("captionPreset");
  const captionInput = document.getElementById("caption");
  const messageInput = document.getElementById("message");
  const fontStyleInput = document.getElementById("fontStyle");
  const fontAnimationInput = document.getElementById("fontAnimation");
  const captionColorInput = document.getElementById("captionColor");
  const captionColorValue = document.getElementById("captionColorValue");
  const audioFileInput = document.getElementById("audioFile");
  const lrcFileInput = document.getElementById("lrcFile");
  const audioElement = document.getElementById("karaokeAudio");
  const audioPlayBtn = document.getElementById("audioPlayBtn");
  const audioPauseBtn = document.getElementById("audioPauseBtn");
  const audioStopBtn = document.getElementById("audioStopBtn");
  const audioFileName = document.getElementById("audioFileName");
  const lrcFileName = document.getElementById("lrcFileName");
  const karaokeStatus = document.getElementById("karaokeStatus");
  const lyricsColorInput = document.getElementById("lyricsColor");
  const lyricsColorValue = document.getElementById("lyricsColorValue");
  const lyricsAnimationInput = document.getElementById("lyricsAnimation");
  const lyricsFontInput = document.getElementById("lyricsFont");
  let lyricEntries = [];
  backgroundVideo.muted = true;
  backgroundVideo.loop = true;
  backgroundVideo.playsInline = true;
  backgroundVideo.src = DEFAULT_BACKGROUND_URL;
  backgroundVideo.addEventListener("loadeddata", () => {
    backgroundVideoStatus.textContent = "Autumn Tree Love Notes MP4 loaded · looping silently behind Galaxy.";
    backgroundVideo.play().catch(() => { backgroundVideoStatus.textContent = "Tap Resume or interact with the preview to start the muted video."; });
  });
  backgroundVideo.addEventListener("error", () => {
    backgroundVideoFailed = true;
    backgroundVideoStatus.textContent = backgroundMode === "default" ? "Built-in MP4 asset is missing; Galaxy remains usable. Add the default MP4 to assets/." : "Could not read this MP4. Choose another video.";
  });
  function setBackgroundVideoSource(src, label, mode) {
    backgroundMode = mode;
    backgroundVideoFailed = false;
    backgroundVideo.pause();
    backgroundVideo.src = src;
    backgroundVideo.load();
    backgroundVideoName.textContent = label;
    backgroundVideoStatus.textContent = "Loading background video…";
  }
  backgroundVideoFile.addEventListener("change", () => {
    const file = backgroundVideoFile.files && backgroundVideoFile.files[0];
    if (!file) return;
    if (file.type && file.type !== "video/mp4") { backgroundVideoStatus.textContent = "Please choose an MP4 video file."; return; }
    if (backgroundObjectUrl) URL.revokeObjectURL(backgroundObjectUrl);
    backgroundObjectUrl = URL.createObjectURL(file);
    setBackgroundVideoSource(backgroundObjectUrl, "Selected: " + file.name, "custom");
  });
  useDefaultBackground.addEventListener("click", () => {
    if (backgroundObjectUrl) { URL.revokeObjectURL(backgroundObjectUrl); backgroundObjectUrl = null; }
    backgroundVideoFile.value = "";
    setBackgroundVideoSource(DEFAULT_BACKGROUND_URL, "Default: Autumn Tree Love Notes · Toyang", "default");
  });
  let audioObjectUrl = null;
  let audioContext = null, audioSource = null, audioAnalyser = null, audioDestination = null, audioFrequencyData = null;
  const previewLyricsState = { lastIndex: -1, changeAt: 0 };
  lyricsColorInput.addEventListener("input", () => { lyricsColorValue.textContent = lyricsColorInput.value.toUpperCase(); });
  function parseLrc(text) {
    const entries = [];
    let offsetMs = 0;
    const offsetMatch = text.match(/^\[offset:([+-]?\d+)\]/im);
    if (offsetMatch) offsetMs = Number(offsetMatch[1]) || 0;
    for (const rawLine of text.split(/\r?\n/)) {
      const tags = [...rawLine.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
      if (!tags.length) continue;
      const lyric = rawLine.replace(/\[[^\]]*\]/g, "").trim();
      if (!lyric) continue;
      for (const tag of tags) {
        const fraction = (tag[3] || "0").padEnd(3, "0").slice(0, 3);
        const time = Math.max(0, Number(tag[1]) * 60 + Number(tag[2]) + Number(fraction) / 1000 + offsetMs / 1000);
        entries.push({ time, text: lyric });
      }
    }
    return entries.sort((a, b) => a.time - b.time);
  }
  function ensureAudioGraph() {
    if (audioContext) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Web Audio is not supported in this browser.");
    audioContext = new AudioContextClass();
    audioSource = audioContext.createMediaElementSource(audioElement);
    audioAnalyser = audioContext.createAnalyser();
    audioAnalyser.fftSize = 128;
    audioAnalyser.smoothingTimeConstant = 0.78;
    audioDestination = audioContext.createMediaStreamDestination();
    audioFrequencyData = new Uint8Array(audioAnalyser.frequencyBinCount);
    audioSource.connect(audioAnalyser);
    audioAnalyser.connect(audioContext.destination);
    audioAnalyser.connect(audioDestination);
  }
  function updateAudioButtons(playing) {
    audioPlayBtn.disabled = playing || !audioElement.src;
    audioPauseBtn.disabled = !playing;
    audioStopBtn.disabled = !audioElement.src;
  }
  audioFileInput.addEventListener("change", () => {
    const file = audioFileInput.files && audioFileInput.files[0];
    if (!file) return;
    if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
    audioObjectUrl = URL.createObjectURL(file);
    audioElement.src = audioObjectUrl;
    audioElement.load();
    audioFileName.textContent = file.name;
    karaokeStatus.textContent = "Audio loaded. Import the matching LRC file, then press Play.";
    updateAudioButtons(false);
  });
  lrcFileInput.addEventListener("change", async () => {
    const file = lrcFileInput.files && lrcFileInput.files[0];
    if (!file) return;
    try {
      const parsed = parseLrc(await file.text());
      if (!parsed.length) throw new Error("No valid [mm:ss.xx] lyric timestamps were found.");
      lyricEntries = parsed;
      previewLyricsState.lastIndex = -1;
      previewLyricsState.changeAt = 0;
      lrcFileName.textContent = file.name + " · " + parsed.length + " timed lines";
      karaokeStatus.textContent = "LRC loaded successfully. " + parsed.length + " timed lyric entries are ready.";
    } catch (error) {
      lyricEntries = [];
      karaokeStatus.textContent = "LRC ERROR: " + error.message;
    }
  });
  audioPlayBtn.addEventListener("click", async () => {
    if (!audioElement.src) { karaokeStatus.textContent = "Import an MP3/audio file first."; return; }
    try {
      ensureAudioGraph();
      await audioContext.resume();
      await audioElement.play();
      updateAudioButtons(true);
      karaokeStatus.textContent = "Playing audio · lyrics follow the song timing.";
    } catch (error) { karaokeStatus.textContent = "AUDIO ERROR: " + error.message; }
  });
  audioPauseBtn.addEventListener("click", () => { audioElement.pause(); updateAudioButtons(false); });
  audioStopBtn.addEventListener("click", () => { audioElement.pause(); audioElement.currentTime = 0; updateAudioButtons(false); });
  audioElement.addEventListener("play", () => updateAudioButtons(true));
  audioElement.addEventListener("pause", () => updateAudioButtons(false));
  audioElement.addEventListener("ended", () => updateAudioButtons(false));

  captionColorInput.addEventListener("input", () => { captionColorValue.textContent = captionColorInput.value.toUpperCase(); });
  const messagePresets = {
    love: {caption:"With Love", message:"May the stars remind you how special you are. You make my universe brighter every day. ❤️"},
    hello: {caption:"Hello, Gorgeous!", message:"Your smile lights up more than a thousand stars. Keep shining just as you are. ✨"},
    goodnight: {caption:"Good Night", message:"May the quiet stars watch over you and bring you peaceful dreams tonight. 🌙"},
    sweetdreams: {caption:"Sweet Dreams", message:"Close your eyes and let the universe wrap you in warmth, peace, and beautiful dreams. 💜"},
    forever: {caption:"Forever Yours", message:"Across every galaxy and through every lifetime, you will always have a special place in my heart. ❤️"},
    special: {caption:"A Special Message", message:"You are one of the brightest lights in my universe. Never forget how much you matter. ✨"}
  };
  captionPreset.addEventListener("change", () => {
    const preset = messagePresets[captionPreset.value];
    if (preset) {
      captionInput.value = preset.caption;
      messageInput.value = preset.message;
    }
  });
  let graffitiFontPromise = null;
  function ensureGraffitiFont() {
    if (!document.fonts) return Promise.resolve([]);
    if (!graffitiFontPromise) {
      graffitiFontPromise = new Promise(resolve => {
        const fontLink = document.createElement("link");
        fontLink.rel = "stylesheet";
        fontLink.href = "https://fonts.googleapis.com/css2?family=Bangers&display=swap";
        fontLink.onload = () => document.fonts.load('bold 31px "Bangers"').then(resolve).catch(() => resolve([]));
        fontLink.onerror = () => {
          console.warn("Graffiti font unavailable; using the built-in fallback.");
          resolve([]);
        };
        document.head.appendChild(fontLink);
      });
    }
    return graffitiFontPromise;
  }
  function syncFontAnimationControl() {
    const graffitiSelected = fontStyleInput.value === "graffiti";
    fontAnimationInput.disabled = !graffitiSelected;
    if (graffitiSelected) ensureGraffitiFont();
  }
  fontStyleInput.addEventListener("change", syncFontAnimationControl);
  syncFontAnimationControl();
  const W = 540, H = 960;
  let paused = false, animationFrame = 0, previewStart = performance.now();

  function random(seed, n) {
    const value = Math.sin(seed * 127.1 + n * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function paintBackground(target) {
    const bg = target;
    const base = bg.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, "#050817");
    base.addColorStop(.36, "#11102f");
    base.addColorStop(.7, "#091b30");
    base.addColorStop(1, "#080817");
    bg.fillStyle = base;
    bg.fillRect(0, 0, W, H);

    const unit = H;
    const clouds = [
      [W*.27,H*.40,unit*.66,"rgba(115,55,230,.15)"],
      [W*.70,H*.46,unit*.62,"rgba(20,150,235,.14)"],
      [W*.48,H*.69,unit*.58,"rgba(230,45,155,.135)"],
      [W*.18,H*.72,unit*.48,"rgba(30,205,175,.11)"],
      [W*.82,H*.25,unit*.50,"rgba(245,165,65,.11)"],
      [W*.52,H*.22,unit*.46,"rgba(105,120,255,.125)"],
      [W*.38,H*.54,unit*.35,"rgba(255,125,190,.065)"]
    ];
    clouds.forEach(c => {
      const haze = bg.createRadialGradient(c[0],c[1],2,c[0],c[1],c[2]);
      haze.addColorStop(0,c[3]);
      haze.addColorStop(.43,c[3].slice(0,c[3].lastIndexOf(",")) + ",.055)");
      haze.addColorStop(1,"rgba(5,8,23,0)");
      bg.fillStyle=haze;
      bg.fillRect(0,0,W,H);
    });

    const cx=W*.5, cy=H*.5, maxR=Math.min(W,H)*.46, hues=[278,190,326];
    for(let arm=0;arm<3;arm++){
      for(const layer of [{w:38,a:.02},{w:20,a:.045},{w:7,a:.19},{w:2.4,a:.48}]){
        bg.save(); bg.globalAlpha=layer.a;
        const grad=bg.createLinearGradient(cx-maxR,cy-maxR,cx+maxR,cy+maxR);
        grad.addColorStop(0,"hsla("+hues[arm]+",95%,66%,0)");
        grad.addColorStop(.48,"hsla("+(hues[arm]+22)+",100%,72%,.85)");
        grad.addColorStop(1,"hsla("+(hues[arm]+65)+",95%,68%,0)");
        bg.strokeStyle=grad; bg.lineWidth=layer.w; bg.lineCap="round"; bg.beginPath();
        for(let step=0;step<=180;step++){
          const t=.18+step/180*4.35*Math.PI, r=7*Math.exp(.30*t), a=t+arm*Math.PI*2/3;
          const x=cx+Math.cos(a)*r*1.35, y=cy+Math.sin(a)*r;
          if(step===0)bg.moveTo(x,y);else bg.lineTo(x,y);
        }
        bg.stroke(); bg.restore();
      }
    }
    const core=bg.createRadialGradient(cx,cy,1,cx,cy,Math.min(W,H)*.115);
    core.addColorStop(0,"rgba(255,255,255,.95)");
    core.addColorStop(.12,"rgba(220,235,255,.72)");
    core.addColorStop(.34,"rgba(155,135,255,.25)");
    core.addColorStop(1,"rgba(120,100,255,0)");
    bg.fillStyle=core; bg.beginPath(); bg.arc(cx,cy,Math.min(W,H)*.115,0,Math.PI*2); bg.fill();
    const dust=bg.createRadialGradient(W*.5,H*.48,unit*.08,W*.5,H*.48,unit*.72);
    dust.addColorStop(0,"rgba(255,255,255,.018)");
    dust.addColorStop(1,"rgba(0,0,0,.34)");
    bg.fillStyle=dust; bg.fillRect(0,0,W,H);
  }

  const background = document.createElement("canvas");
  background.width=W; background.height=H;
  paintBackground(background.getContext("2d"));

  // Cache text layout per LRC array and active line. Text wrapping and
  // measurement happen only when the active lyric changes, not on every frame.
  function lyricsFontCss(style, size) {
    switch (style) {
      case "elegant": return `italic 600 ${size}px "Times New Roman", Georgia, serif`;
      case "modern": return `600 ${size}px Arial, sans-serif`;
      case "cinematic": return `900 ${size}px Impact, "Arial Black", sans-serif`;
      default: return `bold ${size}px Georgia, serif`;
    }
  }

  const lyricLayoutCache = new WeakMap();
  function getLyricLayout(c, lyricsData, index, lyricsFont = "classic") {
    let layouts = lyricLayoutCache.get(lyricsData);
    if (!layouts) {
      layouts = new Map();
      lyricLayoutCache.set(lyricsData, layouts);
    }
    const cacheKey = `${lyricsFont}:${index}`;
    if (layouts.has(cacheKey)) return layouts.get(cacheKey);

    const previous = index > 0 ? lyricsData[index - 1].text : "";
    const current = index >= 0 ? lyricsData[index].text : (lyricsData.length ? "♪  Get ready to sing  ♪" : "♪  Import LRC lyrics  ♪");
    const nextEntry = index >= 0 ? lyricsData[index + 1] : lyricsData[0];
    const next = nextEntry ? nextEntry.text : "";
    c.save();
    c.font = lyricsFontCss(lyricsFont, 25);
    let currentLines = wrapText(c, current, 448).slice(0, 2);
    if (currentLines.length > 1) {
      c.font = lyricsFontCss(lyricsFont, 21);
      currentLines = wrapText(c, current, 448).slice(0, 2);
    }
    const lineWidths = currentLines.map(line => c.measureText(line).width);
    const layout = {
      previousLine: previous ? wrapText(c, previous, 440)[0] || "" : "",
      currentLines,
      lineWidths,
      totalWidth: Math.max(1, lineWidths.reduce((sum, width) => sum + width, 0)),
      nextLine: next ? wrapText(c, next, 440)[0] || "" : ""
    };
    c.restore();
    layouts.set(cacheKey, layout);
    return layout;
  }

  function drawLyricsOverlay(c, seconds, audioTime, lyricsColor, animationStyle, frequencyData, lyricsData = lyricEntries, lyricsFont = "classic", lyricState = previewLyricsState) {
    if (!lyricsData.length && !audioElement.src) return;
    // Binary search keeps lyric lookup fast even for long LRC files.
    let low = 0, high = lyricsData.length - 1, index = -1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (lyricsData[mid].time <= audioTime) {
        index = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    if (index !== lyricState.lastIndex) { lyricState.lastIndex = index; lyricState.changeAt = seconds; }
    const layout = getLyricLayout(c, lyricsData, index, lyricsFont);
    const transition = Math.max(0, Math.min(1, (seconds - lyricState.changeAt) / (animationStyle === "soft" ? .62 : .42)));
    const eased = 1 - Math.pow(1 - transition, 3);
    const centerX = W / 2;
    const currentLines = layout.currentLines;
    const lineHeight = 29;
    const currentHeight = currentLines.length * lineHeight;
    const currentTop = 165 - currentHeight / 2 + 8;
    const lineWidths = layout.lineWidths;
    const totalWidth = layout.totalWidth;
    const nextEntry = index >= 0 ? lyricsData[index + 1] : null;
    const nextTime = nextEntry ? nextEntry.time : (index >= 0 ? lyricsData[index].time + 3.5 : 3.5);
    const currentTime = index >= 0 ? lyricsData[index].time : 0;
    const lyricProgress = index >= 0 ? Math.max(0, Math.min(1, (audioTime - currentTime) / Math.max(.35, nextTime - currentTime))) : 0;
    let consumedWidth = 0;
    c.save();
    c.textAlign = "center";
    c.lineJoin = "round";

    // Lyrics float directly over the galaxy background; no dark panel or shade.

    c.globalAlpha = .98;
    const slideY = (1 - eased) * (animationStyle === "soft" ? 17 : 25);
    c.font = lyricsFontCss(lyricsFont, currentLines.length > 1 ? 21 : 25);
    c.lineWidth = 4;
    c.strokeStyle = "rgba(2,7,24,.96)";
    c.shadowColor = "#020817";
    c.shadowBlur = 13;
    currentLines.forEach((line, lineIndex) => {
      const y = currentTop + lineIndex * lineHeight + slideY;
      const width = lineWidths[lineIndex];
      const left = centerX - width / 2;
      c.strokeText(line, centerX, y);
      c.fillStyle = "rgba(226,237,255,.78)";
      c.shadowColor = "#020817";
      c.shadowBlur = 8;
      c.fillText(line, centerX, y);

      // Karaoke-style left-to-right color sweep follows the LRC time interval.
      const lineReveal = Math.max(0, Math.min(width, totalWidth * lyricProgress - consumedWidth));
      if (lineReveal > 0) {
        c.save();
        c.beginPath();
        c.rect(left - 2, y - 27, lineReveal + 2, 34);
        c.clip();
        c.fillStyle = lyricsColor;
        c.shadowColor = lyricsColor;
        c.shadowBlur = 20;
        c.fillText(line, centerX, y);
        c.restore();
      }
      consumedWidth += width;
    });

    // Fine luminous progress rail under the active lyric.
    const railWidth = 210, railX = centerX - railWidth / 2, railY = 192;
    c.globalAlpha = .72;
    c.shadowBlur = 0;
    c.fillStyle = "rgba(190,210,255,.22)";
    c.fillRect(railX, railY, railWidth, 2);
    c.fillStyle = lyricsColor;
    c.shadowColor = lyricsColor;
    c.shadowBlur = 9;
    c.fillRect(railX, railY, railWidth * lyricProgress, 2);

    c.restore();

    // The equalizer remains in its own lane, below lyrics and above the message.
    const bars = 24, baseY = 225, gap = 5, barWidth = 9;
    c.save();
    c.shadowColor = lyricsColor;
    c.shadowBlur = 10;
    for (let i = 0; i < bars; i++) {
      const bin = frequencyData && frequencyData.length ? Math.min(frequencyData.length - 1, Math.floor(i / bars * frequencyData.length)) : 0;
      const level = frequencyData && frequencyData.length ? frequencyData[bin] / 255 : .12 + Math.abs(Math.sin(seconds * 2.1 + i * .7)) * .18;
      const height = 5 + level * 22;
      const x = centerX - (bars * (barWidth + gap) - gap) / 2 + i * (barWidth + gap);
      c.globalAlpha = .48 + level * .5;
      c.fillStyle = i % 3 === 0 ? "#d9c7ff" : lyricsColor;
      c.beginPath();
      c.roundRect(x, baseY - height, barWidth, height, 4);
      c.fill();
    }
    c.restore();
  }

  function drawVideoCover(c, video) {
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return false;
    const scale = Math.max(W / video.videoWidth, H / video.videoHeight);
    const width = video.videoWidth * scale, height = video.videoHeight * scale;
    c.drawImage(video, (W - width) / 2, (H - height) / 2, width, height);
    return true;
  }

  function drawGalaxy(target, seconds, recipient, caption, message, fontStyle = "normal", fontAnimation = "none", captionColor = "#fff4d6", renderMode = "full", audioTime = 0, lyricsColor = "#8eeaff", animationStyle = "slide", frequencyData = null, lyricsData = lyricEntries, lyricsFont = "classic", lyricState = previewLyricsState) {
    const c=target;
    c.clearRect(0,0,W,H);
    c.fillStyle="#050817"; c.fillRect(0,0,W,H);
    const hasVideoBackground = drawVideoCover(c, backgroundVideo);
    const streakCount = renderMode === "mobile" ? 20 : 34;
    for(let i=0;i<streakCount;i++){
      const seed=i*33.7;
      let x=(random(seed,1)*W+seconds*(random(seed,2)*24-12)+W)%W;
      let y=(random(seed,3)*H+seconds*(34+random(seed,4)*84))%(H+60)-30;
      const tail=10+random(seed,5)*28, hue=[190,215,270,315,45][i%5];
      const color="hsla("+hue+",100%,82%,.92)";
      const trail=c.createLinearGradient(x,y-tail,x,y);
      trail.addColorStop(0,"hsla("+hue+",100%,75%,0)");trail.addColorStop(1,color);
      c.strokeStyle=trail;c.lineWidth=.7+random(seed,6)*.9;c.shadowColor=color;c.shadowBlur=5;
      c.beginPath();c.moveTo(x-5,y-tail);c.lineTo(x,y);c.stroke();
      c.fillStyle="#fff";c.beginPath();c.arc(x,y,1.1,0,Math.PI*2);c.fill();
    }
    c.shadowBlur=0;

    const cometCount = renderMode === "mobile" ? 5 : 8;
    for(let i=0;i<cometCount;i++){
      const speed=7+i*1.65,span=W+H*.35;
      const x=((seconds*speed+i*span*.29)%span)-H*.18;
      const y=H*(.10+i*.105)+Math.sin(seconds*.045+i*2)*H*.10,tail=34+i*5;
      const gradient=c.createLinearGradient(x-tail,y-tail*.28,x,y);
      gradient.addColorStop(0,"rgba(140,210,255,0)");
      gradient.addColorStop(.65,["rgba(190,145,255,.20)","rgba(105,235,255,.22)","rgba(255,155,210,.20)","rgba(255,215,145,.20)"][i%4]);
      gradient.addColorStop(1,"rgba(255,255,255,.95)");
      c.strokeStyle=gradient;c.lineWidth=i<4?2.2:1.45;c.beginPath();
      c.moveTo(x-tail,y-tail*.28);c.lineTo(x,y);c.stroke();
      c.fillStyle="#fff";c.shadowColor=["#c9a7ff","#8beaff","#ffb7e4","#ffe0a6"][i%4];c.shadowBlur=8;
      c.beginPath();c.arc(x,y,1.5,0,Math.PI*2);c.fill();c.shadowBlur=0;
    }


    drawLyricsOverlay(c, seconds, audioTime, lyricsColor, animationStyle, frequencyData, lyricsData, lyricsFont, lyricState);

    // Animated message panel is drawn into the canvas itself, so preview and MP4 match.
    const phase = seconds % 15;
    const fadeIn = Math.max(0, Math.min(1, (phase - .7) / 1.1));
    const fadeOut = Math.max(0, Math.min(1, (15 - phase) / .75));
    const alpha = Math.min(fadeIn, fadeOut);
    if (alpha > 0) {
      const pulse = 1 + Math.sin(seconds * 2.2) * .012;
      const lift = (1 - fadeIn) * 22;
      c.save();
      c.globalAlpha = alpha;
      c.translate(270, 815 + lift);
      c.scale(pulse, pulse);
      c.translate(-270, -815);
      // Fully transparent message overlay: no panel fill or border covers the galaxy.
      c.textAlign = "center";
      c.shadowColor = "#10132f";
      c.shadowBlur = 9;
      const shimmer = .72 + Math.sin(seconds * 3.1) * .18;
      c.fillStyle = "rgba(210,232,255," + shimmer + ")";
      c.font = "bold 13px Georgia";
      c.fillText("✦  A MESSAGE AMONG THE STARS  ✦", 270, 710);

      const captionText = (caption || "With Love").slice(0, 32);
      const graffiti = fontStyle === "graffiti";
      const bounce = graffiti && fontAnimation === "bounce" ? Math.sin(seconds * 5.2) * 5 : 0;
      const neonPulse = graffiti && fontAnimation === "neon" ? .55 + Math.abs(Math.sin(seconds * 3.4)) * .9 : 1;
      c.save();
      c.translate(270, 753 + bounce);
      if (graffiti && fontAnimation === "bounce") c.rotate(Math.sin(seconds * 2.6) * .025);
      c.textAlign = "center";
      c.font = graffiti ? 'bold 31px "Bangers", Impact, sans-serif' : "bold 28px Georgia";
      const captionWidth = c.measureText(captionText).width;
      const captionScale = captionWidth > 470 ? 470 / captionWidth : 1;
      c.scale(captionScale, 1);
      if (graffiti) {
        c.lineJoin = "round";
        c.lineWidth = 5;
        c.strokeStyle = "#171027";
        c.shadowColor = captionColor;
        c.shadowBlur = (fontAnimation === "none" ? 10 : 18) * neonPulse;
        c.strokeText(captionText, 0, 0);
        c.fillStyle = captionColor;
        c.fillText(captionText, 0, 0);
        c.lineWidth = 1.2;
        c.strokeStyle = "rgba(255,255,255,.8)";
        c.strokeText(captionText, 0, 0);
      } else {
        c.shadowColor = "#c6a7ff";
        c.shadowBlur = 18 + Math.sin(seconds * 2.8) * 6;
        c.fillStyle = captionColor;
        c.font = "bold 28px Georgia";
        c.fillText(captionText, 0, 0);
      }
      c.restore();

      c.shadowColor = "#10132f";
      c.shadowBlur = 11;
      c.fillStyle = "#e5d9ff";
      c.font = "bold 19px Georgia";
      c.fillText(recipient.slice(0, 30), 270, 787);

      c.fillStyle = "#ffffff";
      c.font = "17px Georgia";
      wrapText(c, message, 416).slice(0, 4).forEach((line, i) => c.fillText(line, 270, 825 + i * 23));

      c.shadowColor = "#c9b7ff";
      c.shadowBlur = 12;
      c.fillStyle = "#e2d3ff";
      c.font = "italic 16px Georgia";
      c.fillText("With love, always  ♥", 270, 922);
      c.shadowBlur = 0;

      // Small animated orbit sparkles decorate the message card.
      for (let i = 0; i < 6; i++) {
        const a = seconds * (.7 + i * .035) + i * Math.PI / 3;
        const x = 270 + Math.cos(a) * 222;
        const y = 815 + Math.sin(a) * 116;
        const glow = .45 + .45 * Math.abs(Math.sin(seconds * 2 + i));
        c.globalAlpha = alpha * glow;
        c.fillStyle = i % 2 ? "#a8eaff" : "#ffe4a8";
        c.shadowColor = c.fillStyle;
        c.shadowBlur = 10;
        c.beginPath();
        c.arc(x, y, 2 + glow * 1.4, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    c.fillStyle="#d9d2ff";c.font="italic 14px Georgia";c.fillText("Created with love by Asuncion",270,946);
  }

  function wrapText(c,text,maxWidth){
    const words=(text||"").split(/\s+/),lines=[];let line="";
    for(const word of words){
      const test=line?line+" "+word:word;
      if(c.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;
    }
    if(line)lines.push(line);
    return lines;
  }

  const previewModeQuery = window.matchMedia("(max-width: 600px), (pointer: coarse)");

  function previewLoop(now){
    if(!paused){
      const recipient=document.getElementById("recipient").value.trim()||"Someone Special";
      const caption=captionInput.value.trim()||"With Love";
      const message=messageInput.value.trim()||"May your universe always shine with hope, love, and endless possibilities.";
      if (audioAnalyser && audioFrequencyData) audioAnalyser.getByteFrequencyData(audioFrequencyData);
      drawGalaxy(ctx,(now-previewStart)/1000,recipient,caption,message,fontStyleInput.value,fontAnimationInput.value,captionColorInput.value,previewModeQuery.matches?"mobile":"full",audioElement.currentTime||0,lyricsColorInput.value,lyricsAnimationInput.value,audioFrequencyData,lyricEntries,lyricsFontInput.value);
    }
    animationFrame=requestAnimationFrame(previewLoop);
  }
  animationFrame=requestAnimationFrame(previewLoop);

  pauseBtn.addEventListener("click",()=>{paused=true;pauseBtn.hidden=true;resumeBtn.hidden=false;});
  resumeBtn.addEventListener("click",()=>{paused=false;previewStart=performance.now();pauseBtn.hidden=false;resumeBtn.hidden=true;});

  exportBtn.addEventListener("click",async()=>{
    if(exportBtn.disabled)return;
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){
      status.textContent="This browser does not support video recording.";return;
    }
    exportBtn.disabled=true;progressBar.style.width="0%";
    const mobile=window.matchMedia("(max-width:600px), (pointer:coarse)").matches;
    const outW=mobile?720:1080,outH=mobile?1280:1920,scale=outW/W;
    const render=document.createElement("canvas");render.width=outW;render.height=outH;
    const rctx=render.getContext("2d");rctx.scale(scale,scale);
    const recipient=document.getElementById("recipient").value.trim()||"Someone Special";
    const caption=captionInput.value.trim()||"With Love";
    const message=messageInput.value.trim()||"May your universe always shine with hope, love, and endless possibilities.";
    const selectedFontStyle=fontStyleInput.value;
    const selectedFontAnimation=fontAnimationInput.value;
    const selectedCaptionColor=captionColorInput.value;
    let stream=null,recorder=null,ffmpeg=null;
    const exportLyrics = lyricEntries.map(entry => ({time:entry.time,text:entry.text}));
    const exportLyricsColor = lyricsColorInput.value;
    const exportLyricsAnimation = lyricsAnimationInput.value;
    const exportLyricsFont = lyricsFontInput.value;
    const hasAudio = Boolean(audioElement.src);
    const exportLyricsState = { lastIndex: -1, changeAt: 0 };
    let exportAudio = null;
    let exportAudioContext = null;
    let exportAudioSource = null;
    let exportAudioAnalyser = null;
    let exportAudioDestination = null;
    let exportAudioFrequencyData = null;
    let exportDurationMs = 15000;

    try{
      if (hasAudio) {
        exportAudio = new Audio();
        exportAudio.preload = "auto";
        exportAudio.src = audioElement.src;

        await new Promise((resolve, reject) => {
          if (exportAudio.readyState >= 1) { resolve(); return; }
          const ready = () => { cleanup(); resolve(); };
          const failed = () => { cleanup(); reject(new Error("The export audio copy could not be loaded.")); };
          const cleanup = () => {
            exportAudio.removeEventListener("loadedmetadata", ready);
            exportAudio.removeEventListener("error", failed);
          };
          exportAudio.addEventListener("loadedmetadata", ready, {once:true});
          exportAudio.addEventListener("error", failed, {once:true});
          exportAudio.load();
        });

        if (Number.isFinite(exportAudio.duration) && exportAudio.duration > 0) {
          exportDurationMs = exportAudio.duration * 1000;
        }

        const ExportAudioContext = window.AudioContext || window.webkitAudioContext;
        if (!ExportAudioContext) throw new Error("Web Audio is not supported in this browser.");

        exportAudioContext = new ExportAudioContext();
        exportAudioSource = exportAudioContext.createMediaElementSource(exportAudio);
        exportAudioAnalyser = exportAudioContext.createAnalyser();
        exportAudioAnalyser.fftSize = 128;
        exportAudioAnalyser.smoothingTimeConstant = 0.78;
        exportAudioDestination = exportAudioContext.createMediaStreamDestination();
        exportAudioFrequencyData = new Uint8Array(exportAudioAnalyser.frequencyBinCount);

        exportAudioSource.connect(exportAudioAnalyser);
        exportAudioAnalyser.connect(exportAudioDestination);
        await exportAudioContext.resume();
      }
      exportLyricsState.lastIndex = -1;
      exportLyricsState.changeAt = 0;
      status.textContent="Preparing your "+(mobile?"720p mobile":"1080p")+" Galaxy video...";
      if (backgroundVideo.readyState < 2 && !backgroundVideoFailed) {
        await new Promise(resolve => {
          const ready = () => { cleanup(); resolve(); };
          const failed = () => { backgroundVideoFailed = true; cleanup(); resolve(); };
          const cleanup = () => { backgroundVideo.removeEventListener("loadeddata", ready); backgroundVideo.removeEventListener("error", failed); };
          backgroundVideo.addEventListener("loadeddata", ready, {once:true});
          backgroundVideo.addEventListener("error", failed, {once:true});
        });
      }
      if (!backgroundVideoFailed && backgroundVideo.readyState >= 2) {
        try { await backgroundVideo.play(); }
        catch (videoError) { backgroundVideoStatus.textContent = "Background playback unavailable; exporting Galaxy without the video background."; }
      } else {
        backgroundVideoStatus.textContent = "No background MP4 loaded; exporting with the original Galaxy background.";
      }
      if (selectedFontStyle === "graffiti") {
        await ensureGraffitiFont();
        if (document.fonts) await document.fonts.ready;
      }
      stream=render.captureStream(30);
      if (hasAudio) {
        exportAudioDestination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
      }
      const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
      recorder=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
      const chunks=[];
      recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
      const finished=new Promise((resolve,reject)=>{
        recorder.onerror=()=>reject(new Error("Video recording failed."));
        recorder.onstop=()=>resolve();
      });
      recorder.start(1000);
      if (hasAudio) await exportAudio.play();
      const start=performance.now();
      await new Promise(resolve=>{
        function frame(now){
          const elapsed=now-start;
          if (exportAudioAnalyser && exportAudioFrequencyData) exportAudioAnalyser.getByteFrequencyData(exportAudioFrequencyData);
          const songTime = hasAudio ? exportAudio.currentTime : elapsed / 1000;
          drawGalaxy(rctx,elapsed/1000,recipient,caption,message,selectedFontStyle,selectedFontAnimation,selectedCaptionColor,mobile?"mobile":"full",songTime,exportLyricsColor,exportLyricsAnimation,exportAudioFrequencyData,exportLyrics,exportLyricsFont,exportLyricsState);
          progressBar.style.width=Math.min(65,Math.round(elapsed/exportDurationMs*6500)/100)+"%";
          if(elapsed<exportDurationMs&&recorder.state==="recording")requestAnimationFrame(frame);
          else if(recorder.state==="recording"){if(hasAudio)exportAudio.pause();recorder.stop();resolve();}
        }
        requestAnimationFrame(frame);
      });
      await finished;
      if(!chunks.length)throw new Error("No video data was recorded.");
      const webmBlob=new Blob(chunks,{type:recorder.mimeType||"video/webm"});
      if(!window.FFmpegWASM||!window.FFmpegUtil)throw new Error("FFmpeg library did not load. Check your internet connection.");
      status.textContent="Loading MP4 conversion engine...";
      const {FFmpeg}=window.FFmpegWASM;
      const {fetchFile}=window.FFmpegUtil;
      ffmpeg=new FFmpeg();
      ffmpeg.on("progress",({progress})=>{
        if(Number.isFinite(progress)&&progress>=0){
          const pct=Math.min(99,Math.round(progress*100));
          progressBar.style.width=(65+pct*.35)+"%";
          status.textContent="MP4 conversion: "+pct+"%";
        }
      });
      const base=new URL("assets/",document.baseURI).href;
      await ffmpeg.load({
        coreURL:base+"ffmpeg-core-esm.js",
        wasmURL:base+"ffmpeg-core-esm.wasm",
        classWorkerURL:base+"814.ffmpeg.js"
      });
      status.textContent="Converting Galaxy animation to MP4...";
      await ffmpeg.writeFile("galaxy-input.webm",await fetchFile(webmBlob));
      await ffmpeg.exec(["-i","galaxy-input.webm","-map","0:v:0","-map","0:a?","-c:v","mpeg4","-b:v","4500k","-maxrate","5500k","-bufsize","9000k","-threads","1","-r","30","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart","Galaxy-Big-Bang-Love-Note.mp4"]);
      const data=await ffmpeg.readFile("Galaxy-Big-Bang-Love-Note.mp4");
      const mp4Blob=new Blob([data],{type:"video/mp4"});
      const url=URL.createObjectURL(mp4Blob);
      const a=document.createElement("a");a.href=url;a.download="Galaxy-Big-Bang-Love-Note.mp4";
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
      progressBar.style.width="100%";
      status.textContent="Galaxy MP4 is ready. Check your Downloads folder.";
      try{await ffmpeg.deleteFile("galaxy-input.webm");await ffmpeg.deleteFile("Galaxy-Big-Bang-Love-Note.mp4");}catch(e){}
    }catch(error){
      console.error(error);
      status.textContent="MP4 ERROR: "+(error.message||String(error));
    }finally{
      if(recorder&&recorder.state==="recording")recorder.stop();
      if(hasAudio && exportAudio) {
        exportAudio.pause();
        exportAudio.removeAttribute("src");
        exportAudio.load();
      }
      if(stream)stream.getTracks().forEach(track=>track.stop());
      if(exportAudioContext) {
        try { await exportAudioContext.close(); } catch(e) {}
      }
      if(ffmpeg){try{ffmpeg.terminate();}catch(e){}}
      exportBtn.disabled=false;
    }
  });
})();