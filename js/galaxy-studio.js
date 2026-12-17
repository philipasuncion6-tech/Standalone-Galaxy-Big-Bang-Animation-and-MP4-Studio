(() => {
  "use strict";

  const canvas = document.getElementById("galaxyCanvas");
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
  const builtInSongSelect = document.getElementById("builtInSong");
  const galaxyThemeSelect = document.getElementById("galaxyTheme");
  const builtInSongMeta = document.getElementById("builtInSongMeta");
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
  const gifBackgroundInput = document.getElementById("gifBackgroundFile");
  const clearGifBackgroundBtn = document.getElementById("clearGifBackgroundBtn");
  const gifBackgroundName = document.getElementById("gifBackgroundName");
  const photoBackgroundInput = document.getElementById("photoBackgroundFile");
  const clearPhotoBackgroundBtn = document.getElementById("clearPhotoBackgroundBtn");
  const photoBackgroundName = document.getElementById("photoBackgroundName");
  let photoBackgroundImage = null;
  let photoBackgroundObjectUrl = null;
  // Galaxy 1 photo motion: rotate the complete luminous disk as one layer.
  // A mirrored edge-extended source prevents crop seams as the disk turns.
  // A wide feathered matte keeps the far outer starfield stationary.
  const rotatingGalaxySourceCanvas = document.createElement("canvas");
  const rotatingGalaxySourceContext = rotatingGalaxySourceCanvas.getContext("2d");
  const rotatingGalaxyCanvas = document.createElement("canvas");
  const rotatingGalaxyContext = rotatingGalaxyCanvas.getContext("2d");
  let rotatingGalaxySize = "";
  function drawRotatingGalaxyPhoto(target, image, width, height, seconds) {
    const sizeKey = width + "x" + height;
    if (rotatingGalaxySize !== sizeKey) {
      rotatingGalaxySourceCanvas.width = width * 3;
      rotatingGalaxySourceCanvas.height = height * 3;
      rotatingGalaxyCanvas.width = width * 3;
      rotatingGalaxyCanvas.height = height * 3;
      rotatingGalaxySize = sizeKey;
    }
    // Mirror the still image around its edges so rotation never exposes a
    // rectangular transparent seam. The central tile remains the exact photo.
    rotatingGalaxySourceContext.clearRect(0, 0, width * 3, height * 3);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        rotatingGalaxySourceContext.save();
        rotatingGalaxySourceContext.translate(col * width + (col !== 1 ? width : 0),
                                               row * height + (row !== 1 ? height : 0));
        rotatingGalaxySourceContext.scale(col !== 1 ? -1 : 1, row !== 1 ? -1 : 1);
        rotatingGalaxySourceContext.drawImage(image, 0, 0, width, height);
        rotatingGalaxySourceContext.restore();
      }
    }
    const cx = width * 0.5;
    const cy = height * 0.44;
    const pcx = width + cx;
    const pcy = height + cy;
    const radius = Math.min(width, height) * 0.80;
    rotatingGalaxyContext.clearRect(0, 0, width * 3, height * 3);
    rotatingGalaxyContext.save();
    rotatingGalaxyContext.translate(pcx, pcy);
    rotatingGalaxyContext.rotate((seconds * Math.PI * 2) / 36);
    rotatingGalaxyContext.translate(-pcx, -pcy);
    rotatingGalaxyContext.drawImage(rotatingGalaxySourceCanvas, 0, 0);
    rotatingGalaxyContext.restore();
    rotatingGalaxyContext.save();
    rotatingGalaxyContext.globalCompositeOperation = "destination-in";
    const matte = rotatingGalaxyContext.createRadialGradient(pcx, pcy, radius * 0.86, pcx, pcy, radius);
    matte.addColorStop(0, "rgba(255,255,255,1)");
    matte.addColorStop(0.72, "rgba(255,255,255,1)");
    matte.addColorStop(1, "rgba(255,255,255,0)");
    rotatingGalaxyContext.fillStyle = matte;
    rotatingGalaxyContext.fillRect(0, 0, width * 3, height * 3);
    rotatingGalaxyContext.restore();
    target.drawImage(image, 0, 0, width, height);
    target.drawImage(rotatingGalaxyCanvas, width, height, width, height, 0, 0, width, height);
  }

  photoBackgroundInput.addEventListener("change", () => {
    const file = photoBackgroundInput.files && photoBackgroundInput.files[0];
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type) && !/\.(jpe?g|png)$/i.test(file.name)) {
      photoBackgroundName.textContent = "Please choose a JPG or PNG photo.";
      photoBackgroundInput.value = "";
      return;
    }
    if (photoBackgroundObjectUrl) URL.revokeObjectURL(photoBackgroundObjectUrl);
    photoBackgroundObjectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      photoBackgroundImage = image;
      photoBackgroundName.textContent = file.name + " · static photo with live particle overlay";
      clearPhotoBackgroundBtn.disabled = false;
    };
    image.onerror = () => {
      photoBackgroundImage = null;
      photoBackgroundName.textContent = "Could not load this photo. Choose another image.";
      clearPhotoBackgroundBtn.disabled = true;
    };
    image.src = photoBackgroundObjectUrl;
  });
  clearPhotoBackgroundBtn.addEventListener("click", () => {
    photoBackgroundImage = null;
    if (photoBackgroundObjectUrl) URL.revokeObjectURL(photoBackgroundObjectUrl);
    photoBackgroundObjectUrl = null;
    photoBackgroundInput.value = "";
    photoBackgroundName.textContent = "Animated Galaxy artwork active";
    clearPhotoBackgroundBtn.disabled = true;
  });
  // Decode GIF frames explicitly instead of relying on Chromium's animated
  // HTMLImageElement clock (which can stall when sampled by canvas capture).
  // The decoded frame canvas is shared by Preview and MP4 rendering.
  const gifBackgroundFrameCanvas = document.createElement("canvas");
  gifBackgroundFrameCanvas.id = "gifBackgroundFrameCanvas";
  const gifBackgroundFrameContext = gifBackgroundFrameCanvas.getContext("2d");
  gifBackgroundFrameCanvas.hidden = true;
  gifBackgroundFrameCanvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(gifBackgroundFrameCanvas);
  let gifBackgroundDecoder = null;
  let gifBackgroundFallbackImage = null;
  let gifBackgroundFrameTimer = null;
  let gifBackgroundObjectUrl = null;
  let gifBackgroundReady = false;
  let gifBackgroundFrameIndex = 0;
  let gifBackgroundFrameCount = 0;

  function stopGifBackground() {
    if (gifBackgroundFrameTimer !== null) {
      clearTimeout(gifBackgroundFrameTimer);
      gifBackgroundFrameTimer = null;
    }
    if (gifBackgroundDecoder) {
      try { gifBackgroundDecoder.close(); } catch (error) {}
      gifBackgroundDecoder = null;
    }
    if (gifBackgroundFallbackImage) {
      gifBackgroundFallbackImage.onload = null;
      gifBackgroundFallbackImage.onerror = null;
      gifBackgroundFallbackImage = null;
    }
    gifBackgroundReady = false;
    gifBackgroundFrameIndex = 0;
    gifBackgroundFrameCount = 0;
    gifBackgroundFrameCanvas.width = 0;
    gifBackgroundFrameCanvas.height = 0;
  }

  async function loadGifBackground(file) {
    stopGifBackground();
    try {
      if (typeof ImageDecoder !== "undefined") {
        const bytes = await file.arrayBuffer();
        const decoder = new ImageDecoder({ data: bytes, type: "image/gif" });
        await decoder.tracks.ready;
        const track = decoder.tracks.selectedTrack;
        const frameCount = Math.max(1, track.frameCount || 1);
        const first = await decoder.decode({ frameIndex: 0, completeFramesOnly: true });
        const firstFrame = first.image;
        gifBackgroundFrameCanvas.width = firstFrame.displayWidth || firstFrame.codedWidth;
        gifBackgroundFrameCanvas.height = firstFrame.displayHeight || firstFrame.codedHeight;
        gifBackgroundFrameContext.drawImage(firstFrame, 0, 0);
        const firstDuration = Math.max(20, (firstFrame.duration || 100000) / 1000);
        firstFrame.close();
        gifBackgroundDecoder = decoder;
        gifBackgroundFrameCount = frameCount;
        gifBackgroundFrameIndex = 1;
        gifBackgroundReady = true;
        gifBackgroundName.textContent = file.name + " · animated GIF background active";
        clearGifBackgroundBtn.disabled = false;

        const advanceFrame = async () => {
          if (!gifBackgroundDecoder || !gifBackgroundReady) return;
          try {
            const decoded = await gifBackgroundDecoder.decode({
              frameIndex: gifBackgroundFrameIndex,
              completeFramesOnly: true
            });
            const frame = decoded.image;
            gifBackgroundFrameContext.clearRect(0, 0, gifBackgroundFrameCanvas.width, gifBackgroundFrameCanvas.height);
            gifBackgroundFrameContext.drawImage(frame, 0, 0);
            const duration = Math.max(20, (frame.duration || 100000) / 1000);
            frame.close();
            gifBackgroundFrameIndex = (gifBackgroundFrameIndex + 1) % gifBackgroundFrameCount;
            gifBackgroundFrameTimer = setTimeout(advanceFrame, duration);
          } catch (error) {
            gifBackgroundName.textContent = "GIF playback stopped: " + (error.message || "decode error");
          }
        };
        gifBackgroundFrameTimer = setTimeout(advanceFrame, firstDuration);
        return;
      }

      // Compatibility fallback for browsers without WebCodecs ImageDecoder.
      const image = new Image();
      gifBackgroundFallbackImage = image;
      image.onload = () => {
        if (gifBackgroundFallbackImage !== image) return;
        gifBackgroundFrameCanvas.width = image.naturalWidth;
        gifBackgroundFrameCanvas.height = image.naturalHeight;
        gifBackgroundFrameContext.drawImage(image, 0, 0);
        gifBackgroundReady = true;
        gifBackgroundName.textContent = file.name + " · GIF background active (browser decoder)";
        clearGifBackgroundBtn.disabled = false;
      };
      image.onerror = () => {
        gifBackgroundName.textContent = "Could not load this GIF. Choose another file.";
        clearGifBackgroundBtn.disabled = true;
      };
      image.src = gifBackgroundObjectUrl;
    } catch (error) {
      stopGifBackground();
      gifBackgroundName.textContent = "Could not decode this GIF: " + (error.message || "unsupported format");
      clearGifBackgroundBtn.disabled = true;
    }
  }

  gifBackgroundInput.addEventListener("change", () => {
    const file = gifBackgroundInput.files && gifBackgroundInput.files[0];
    if (!file) return;
    if (file.type !== "image/gif" && !/\\.gif$/i.test(file.name)) {
      gifBackgroundName.textContent = "Please select a GIF image.";
      gifBackgroundInput.value = "";
      return;
    }
    if (gifBackgroundObjectUrl) URL.revokeObjectURL(gifBackgroundObjectUrl);
    gifBackgroundObjectUrl = URL.createObjectURL(file);
    gifBackgroundName.textContent = "Decoding GIF frames...";
    clearGifBackgroundBtn.disabled = true;
    loadGifBackground(file);
  });
  clearGifBackgroundBtn.addEventListener("click", () => {
    stopGifBackground();
    if (gifBackgroundObjectUrl) URL.revokeObjectURL(gifBackgroundObjectUrl);
    gifBackgroundObjectUrl = null;
    gifBackgroundInput.value = "";
    gifBackgroundName.textContent = "Original Galaxy background active";
    clearGifBackgroundBtn.disabled = true;
  });
  let lyricEntries = [];
  let audioObjectUrl = null;
  let audioContext = null, audioSource = null, audioAnalyser = null, audioDestination = null, audioFrequencyData = null;
  const previewLyricState = { lastIndex: -1, changedAt: 0, lastAudioTime: -1 };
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
  const builtInSongs = {
    ilocano: { name: "TOYANG · Ilocano Version", audio: "songs/Ilocano/song.mp3", lyrics: "songs/Ilocano/lyrics.lrc", design: "ilocano" },
    japanese: { name: "TOYANG · Japanese Version", audio: "songs/Japanese/song.mp3", lyrics: "songs/Japanese/lyrics.lrc", design: "japanese" },
    tagalog: { name: "TOYANG · Tagalog Version", audio: "songs/Tagalog/song.mp3", lyrics: "songs/Tagalog/lyrics.lrc", design: "tagalog" }
  };
  let builtInLoadToken = 0;
  builtInSongSelect.addEventListener("change", async () => {
    const song = builtInSongs[builtInSongSelect.value];
    if (!song) return;
    const token = ++builtInLoadToken;
    selectedGalaxyDesign = song.design;
    if (galaxyThemeSelect) galaxyThemeSelect.value = song.design;
    audioElement.pause();
    audioElement.currentTime = 0;
    if (audioObjectUrl) { URL.revokeObjectURL(audioObjectUrl); audioObjectUrl = null; }
    lyricEntries = [];
    previewLyricState.lastIndex = -1;
    previewLyricState.lastAudioTime = -1;
    audioFileInput.value = "";
    lrcFileInput.value = "";
    audioElement.src = song.audio;
    audioElement.load();
    audioFileName.textContent = song.name;
    lrcFileName.textContent = "Loading synchronized lyrics…";
    builtInSongMeta.textContent = song.name + " · " + song.design.toUpperCase() + " Galaxy selected.";
    karaokeStatus.textContent = "Loading built-in MP3 and matching LRC…";
    updateAudioButtons(false);
    try {
      const response = await fetch(song.lyrics);
      if (!response.ok) throw new Error("Could not load LRC (" + response.status + ").");
      const parsed = parseLrc(await response.text());
      if (token !== builtInLoadToken) return;
      if (!parsed.length) throw new Error("No valid timed lyrics found.");
      lyricEntries = parsed;
      previewLyricState.lastIndex = -1;
      previewLyricState.lastAudioTime = -1;
      lrcFileName.textContent = song.name + " · " + parsed.length + " timed lines";
      builtInSongMeta.textContent = song.name + " · " + parsed.length + " lyrics ready · " + song.design.toUpperCase() + " Galaxy.";
      karaokeStatus.textContent = song.name + " loaded. Press Play when ready.";
      updateAudioButtons(false);
    } catch (error) {
      if (token !== builtInLoadToken) return;
      lyricEntries = [];
      lrcFileName.textContent = "Built-in LRC failed to load";
      builtInSongMeta.textContent = "Song loading error.";
      karaokeStatus.textContent = "BUILT-IN SONG ERROR: " + error.message;
      updateAudioButtons(false);
    }
  });

  audioFileInput.addEventListener("change", () => {
    const file = audioFileInput.files && audioFileInput.files[0];
    if (!file) return;
    builtInLoadToken++;
    builtInSongSelect.value = "";
    builtInSongMeta.textContent = "Custom song selected · current Galaxy design retained."; 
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
      previewLyricState.lastIndex = -1;
      previewLyricState.lastAudioTime = -1;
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
  let selectedGalaxyDesign = "ilocano";
  const galaxyDesignMotion = {
    ilocano: { speed: .030, pulse: .34, arms: 2, pitch: .205, ellipse: .88, twist: .22, colors: ["#fff0c8", "#ffb66f", "#ff6f55", "#63dfff", "#a98cff"] },
    japanese: { speed: .022, pulse: .27, arms: 3, pitch: .255, ellipse: .72, twist: -.38, colors: ["#ff9ed8", "#a9f5ff", "#d8b8ff"] },
    tagalog: { speed: .026, pulse: .39, arms: 2, pitch: .155, ellipse: 1.02, twist: .62, colors: ["#ffd16f", "#ff8fc5", "#83caff"] }
  };

  if (galaxyThemeSelect) {
    galaxyThemeSelect.value = selectedGalaxyDesign;
    galaxyThemeSelect.addEventListener("change", () => {
      const next = galaxyThemeSelect.value;
      if (!galaxyDesignMotion[next]) return;
      selectedGalaxyDesign = next;
      builtInSongMeta.textContent = "Galaxy " + (next === "ilocano" ? "1" : next === "japanese" ? "2" : "3") + " selected · " + next.toUpperCase() + " visual theme.";
    });
  }

  function random(seed, n) {
    const value = Math.sin(seed * 127.1 + n * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function paintBackground(target, includeSpiral = true) {
    const bg = target;
    const cx = W * 0.5, cy = H * 0.47, radius = Math.min(W, H) * 0.49;
    const base = bg.createRadialGradient(cx, cy, 2, cx, cy, radius * 2.15);
    // Lift the deep-space floor so the portrait canvas stays richly nebular,
    // while preserving a dark navy edge instead of a broad near-black vignette.
    base.addColorStop(0, "#41466f");
    base.addColorStop(.34, "#252e54");
    base.addColorStop(.72, "#111d39");
    base.addColorStop(1, "#102044");
    bg.fillStyle = base;
    bg.fillRect(0, 0, W, H);

    // Broad, low-contrast interstellar clouds establish depth without a neon haze.
    // Wider, overlapping nebula veils brighten the portrait around the
    // existing spiral; they do not enlarge, rotate, or move the galaxy itself.
    const clouds = [
      [cx - radius*.48, cy - radius*.34, radius*1.18, "rgba(105,132,255,.38)"],
      [cx + radius*.48, cy - radius*.12, radius*1.26, "rgba(42,190,220,.34)"],
      [cx + radius*.16, cy + radius*.46, radius*1.22, "rgba(220,75,170,.33)"],
      [cx - radius*.62, cy + radius*.28, radius*1.08, "rgba(48,160,190,.29)"],
      [cx + radius*.10, cy - radius*.62, radius*1.02, "rgba(235,170,105,.27)"]
    ];
    for (const cloud of clouds) {
      const haze = bg.createRadialGradient(cloud[0], cloud[1], 1, cloud[0], cloud[1], cloud[2]);
      haze.addColorStop(0, cloud[3]);
      haze.addColorStop(.42, cloud[3].replace(/,[^,]+\)$/, ",.085)"));
      haze.addColorStop(1, "rgba(2,5,15,0)");
      bg.fillStyle = haze;
      bg.fillRect(0, 0, W, H);
    }

    if (includeSpiral) {
    // Two logarithmic spiral arms with a natural outward fade.
    // Broad, overlapping color clouds taper gradually; no hard tube-like core.
    const armColors = [
      ["rgba(112,155,255,.24)", "rgba(120,177,255,.34)", "rgba(205,190,255,.02)"],
      ["rgba(65,193,208,.20)", "rgba(218,126,190,.30)", "rgba(245,185,130,.02)"]
    ];
    for (let arm = 0; arm < 2; arm++) {
      const points = [];
      for (let step = 0; step <= 300; step++) {
        const t = .20 + step / 300 * Math.PI * 3.05;
        const r = radius * .105 * Math.exp(.205 * t);
        const a = t + arm * Math.PI + .22;
        points.push({
          x: cx + Math.cos(a) * r * 1.16,
          y: cy + Math.sin(a) * r * .88
        });
      }

      // Paint short overlapping sections so width, color and light diffuse
      // progressively from the inner arm toward a soft, vanishing outer tip.
      const chunks = 30;
      for (let chunk = 0; chunk < chunks; chunk++) {
        const p = (chunk + .5) / chunks;
        const fade = Math.pow(1 - p, 1.18);
        const width = 5 + 62 * Math.pow(1 - p, .82);
        const alpha = .025 + .30 * fade;
        const from = Math.floor(chunk / chunks * 300);
        const to = Math.min(300, Math.ceil((chunk + 1) / chunks * 300));
        const gradient = bg.createLinearGradient(
          points[from].x, points[from].y, points[to].x, points[to].y
        );
        gradient.addColorStop(0, armColors[arm][0]);
        gradient.addColorStop(.58, armColors[arm][1]);
        gradient.addColorStop(1, armColors[arm][2]);

        bg.save();
        bg.globalAlpha = alpha;
        bg.strokeStyle = gradient;
        bg.lineWidth = width;
        bg.lineCap = "round";
        bg.lineJoin = "round";
        bg.shadowColor = arm === 0 ? "rgba(105,145,255,.42)" : "rgba(220,115,185,.34)";
        bg.shadowBlur = 7 + 22 * fade;
        bg.beginPath();
        bg.moveTo(points[from].x, points[from].y);
        for (let i = from + 1; i <= to; i++) bg.lineTo(points[i].x, points[i].y);
        bg.stroke();
        bg.restore();
      }
    }

    // Small, fixed star-forming knots sit inside the arms; no frame-by-frame particles.
    for (let i = 0; i < 92; i++) {
      const arm = i % 2;
      const t = .35 + random(i + 19, 1) * Math.PI * 2.9;
      const r = radius * .105 * Math.exp(.205 * t);
      const a = t + arm * Math.PI + .22 + (random(i + 19, 2) - .5) * .34;
      const x = cx + Math.cos(a) * r * 1.16;
      const y = cy + Math.sin(a) * r * .88;
      const size = .55 + random(i + 19, 3) * 1.35;
      bg.globalAlpha = .12 + random(i + 19, 4) * .34;
      bg.fillStyle = i % 4 === 0 ? "#ffd7c2" : (i % 3 === 0 ? "#b7d9ff" : "#e8d9ff");
      bg.beginPath();
      bg.arc(x, y, size, 0, Math.PI * 2);
      bg.fill();
    }
    }
    bg.globalAlpha = 1;

    // Dense but restrained central bulge and luminous galactic nucleus.
    const bulge = bg.createRadialGradient(cx, cy, 1, cx, cy, radius * .29);
    bulge.addColorStop(0, "rgba(255,250,235,.96)");
    bulge.addColorStop(.10, "rgba(255,220,197,.68)");
    bulge.addColorStop(.28, "rgba(220,190,255,.40)");
    bulge.addColorStop(.62, "rgba(125,137,231,.16)");
    bulge.addColorStop(1, "rgba(80,100,190,0)");
    bg.fillStyle = bulge;
    bg.beginPath();
    bg.ellipse(cx, cy, radius*.27, radius*.19, -.12, 0, Math.PI*2);
    bg.fill();

    const core = bg.createRadialGradient(cx, cy, 0, cx, cy, radius*.075);
    core.addColorStop(0, "rgba(255,255,255,1)");
    core.addColorStop(.10, "rgba(255,233,220,.98)");
    core.addColorStop(.30, "rgba(215,203,255,.62)");
    core.addColorStop(1, "rgba(132,145,255,0)");
    bg.fillStyle = core;
    bg.beginPath();
    bg.arc(cx, cy, radius*.075, 0, Math.PI*2);
    bg.fill();

    // Fine background stars, fixed in place for stable Preview/MP4 frame matching.
    for (let i = 0; i < 430; i++) {
      const x = random(i + 401, 1) * W;
      const y = random(i + 401, 2) * H;
      const r = .28 + random(i + 401, 3) * .78;
      bg.globalAlpha = .10 + random(i + 401, 4) * .42;
      bg.fillStyle = i % 9 === 0 ? "#d9e8ff" : "#f4efff";
      bg.beginPath();
      bg.arc(x, y, r, 0, Math.PI*2);
      bg.fill();
    }
    bg.globalAlpha = 1;

    const vignette = bg.createRadialGradient(cx, cy, radius*.45, cx, cy, radius*1.75);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(.72, "rgba(0,0,0,.025)");
    vignette.addColorStop(1, "rgba(0,0,0,.035)");
    bg.fillStyle = vignette;
    bg.fillRect(0, 0, W, H);
  }

  // Two low-resolution, pre-rendered nebula veils keep motion alive without
  // rebuilding expensive gradients on every animation frame.
  function createNebulaFlowLayer(blobs) {
    const layer = document.createElement("canvas");
    layer.width = 270;
    layer.height = 480;
    const layerContext = layer.getContext("2d");
    for (const blob of blobs) {
      const haze = layerContext.createRadialGradient(blob.x, blob.y, 1, blob.x, blob.y, blob.radius);
      haze.addColorStop(0, blob.center);
      haze.addColorStop(.48, blob.mid);
      haze.addColorStop(1, "rgba(0,0,0,0)");
      layerContext.fillStyle = haze;
      layerContext.fillRect(0, 0, layer.width, layer.height);
    }
    return layer;
  }

  const nebulaFlowLayers = [
    createNebulaFlowLayer([
      {x:48,y:112,radius:178,center:"rgba(75,145,255,.34)",mid:"rgba(65,115,235,.07)"},
      {x:208,y:218,radius:190,center:"rgba(190,86,220,.25)",mid:"rgba(170,75,205,.055)"},
      {x:112,y:402,radius:164,center:"rgba(48,190,205,.23)",mid:"rgba(45,160,195,.05)"}
    ]),
    createNebulaFlowLayer([
      {x:214,y:70,radius:178,center:"rgba(245,174,112,.20)",mid:"rgba(220,140,105,.045)"},
      {x:64,y:282,radius:190,center:"rgba(224,92,165,.23)",mid:"rgba(195,75,155,.05)"},
      {x:212,y:430,radius:158,center:"rgba(85,135,245,.20)",mid:"rgba(70,115,220,.045)"}
    ])
  ];

  function drawNebulaFlow(c, seconds, renderMode) {
    const mobile = renderMode === "mobile";
    c.save();
    c.globalCompositeOperation = "screen";
    for (let i = 0; i < nebulaFlowLayers.length; i++) {
      const driftX = Math.sin(seconds * .105 + i * 2.1) * (mobile ? 4 : 6);
      const driftY = Math.cos(seconds * .087 + i * 1.7) * (mobile ? 5 : 7);
      const rotation = seconds * (i === 0 ? .0028 : -.0023);
      const scale = 1 + Math.sin(seconds * .075 + i) * .009;
      c.save();
      c.globalAlpha = mobile ? .27 : .34;
      c.translate(W * .5 + driftX, H * .5 + driftY);
      c.rotate(rotation);
      c.scale(scale, scale);
      c.drawImage(nebulaFlowLayers[i], -W * .5, -H * .5, W, H);
      c.restore();
    }
    c.restore();
  }

  const backgroundBase = document.createElement("canvas");
  backgroundBase.width = W; backgroundBase.height = H;
  paintBackground(backgroundBase.getContext("2d"), false);

  // Each song receives its own cached, animated-ready Galaxy identity.
  // All three retain the same natural spiral foundation; the color clouds,
  // luminous ribbons and sparkle field are independently composed per design.
  function createDesignBackground(key, palette) {
    const layer = document.createElement("canvas");
    layer.width = W; layer.height = H;
    const g = layer.getContext("2d");
    g.drawImage(backgroundBase, 0, 0);
    g.save();
    g.globalCompositeOperation = "screen";
    palette.clouds.forEach(cloud => {
      const haze = g.createRadialGradient(cloud.x, cloud.y, 1, cloud.x, cloud.y, cloud.r);
      haze.addColorStop(0, cloud.color);
      haze.addColorStop(.42, cloud.mid);
      haze.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = haze;
      g.fillRect(0, 0, W, H);
    });
    // Each design has a genuinely different spiral geometry, not merely a palette swap.
    const shape = galaxyDesignMotion[key];
    for (let arm = 0; arm < shape.arms; arm++) {
      const points = [];
      for (let n = 0; n <= 220; n++) {
        const t = .18 + n / 220 * Math.PI * 3.15;
        const r = Math.min(W, H) * .49 * .105 * Math.exp(shape.pitch * t);
        const a = t + arm * Math.PI * 2 / shape.arms + shape.twist;
        const asymmetry = key === "tagalog" ? 1 + .10 * Math.sin(t * 1.35 + arm) : 1;
        points.push([
          W * .5 + Math.cos(a) * r * 1.16 * asymmetry,
          H * .47 + Math.sin(a) * r * shape.ellipse
        ]);
      }
      for (let chunk = 0; chunk < 22; chunk++) {
        const from = Math.floor(chunk / 22 * 220);
        const to = Math.min(220, Math.ceil((chunk + 1) / 22 * 220));
        const fade = Math.pow(1 - (chunk + .5) / 22, 1.12);
        g.save();
        g.globalAlpha = .075 + .17 * fade;
        g.strokeStyle = palette.ribbons[(chunk + arm) % palette.ribbons.length];
        g.lineWidth = 2.5 + 20 * fade;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.shadowColor = palette.ribbons[(chunk + arm) % palette.ribbons.length];
        g.shadowBlur = 9 + 17 * fade;
        g.beginPath();
        g.moveTo(points[from][0], points[from][1]);
        for (let p = from + 1; p <= to; p++) g.lineTo(points[p][0], points[p][1]);
        g.stroke();
        g.restore();
      }
    }
    // A small number of jewel-like fixed diamond stars are baked into the cache.
    for (let i = 0; i < 34; i++) {
      const x = random(i + (key === "japanese" ? 900 : key === "tagalog" ? 1800 : 300), 1) * W;
      const y = random(i + 700, 2) * H;
      const radius = 1 + random(i + 700, 3) * 1.4;
      g.globalAlpha = .16 + random(i + 700, 4) * .25;
      g.fillStyle = palette.ribbons[i % palette.ribbons.length];
      g.beginPath();
      g.moveTo(x, y - radius * 2.4); g.lineTo(x + radius * .55, y);
      g.lineTo(x, y + radius * 2.4); g.lineTo(x - radius * .55, y); g.closePath();
      g.fill();
    }
    g.restore();
    return layer;
  }

  const galaxyBackgrounds = {
    ilocano: createDesignBackground("ilocano", {
      clouds: [
        {x:110,y:260,r:260,color:"rgba(65,150,255,.36)",mid:"rgba(55,135,245,.09)"},
        {x:390,y:430,r:290,color:"rgba(40,220,210,.27)",mid:"rgba(35,180,205,.07)"},
        {x:280,y:690,r:250,color:"rgba(255,190,105,.23)",mid:"rgba(240,160,90,.06)"}
      ],
      ribbons:["#79c9ff","#b9a9ff","#f6d49c"]
    }),
    japanese: createDesignBackground("japanese", {
      clouds: [
        {x:130,y:330,r:270,color:"rgba(255,85,180,.34)",mid:"rgba(235,90,190,.09)"},
        {x:405,y:370,r:270,color:"rgba(65,220,255,.32)",mid:"rgba(65,190,245,.08)"},
        {x:270,y:710,r:280,color:"rgba(170,100,255,.29)",mid:"rgba(145,85,235,.07)"}
      ],
      ribbons:["#ff9bd8","#8feaff","#c8a9ff"]
    }),
    tagalog: createDesignBackground("tagalog", {
      clouds: [
        {x:100,y:380,r:280,color:"rgba(255,175,65,.31)",mid:"rgba(245,140,65,.08)"},
        {x:410,y:300,r:260,color:"rgba(255,80,165,.31)",mid:"rgba(225,70,155,.08)"},
        {x:275,y:720,r:290,color:"rgba(60,145,255,.32)",mid:"rgba(55,125,235,.08)"}
      ],
      ribbons:["#ffd16f","#ff8fc5","#83caff"]
    })
  };

  // Cache text layout per LRC array and active line. Text wrapping and
  // measurement happen only when the active lyric changes, not on every frame.
  const lyricLayoutCache = new WeakMap();
  function getLyricLayout(c, lyricsData, index) {
    let layouts = lyricLayoutCache.get(lyricsData);
    if (!layouts) {
      layouts = new Map();
      lyricLayoutCache.set(lyricsData, layouts);
    }
    if (layouts.has(index)) return layouts.get(index);

    const previous = index > 0 ? lyricsData[index - 1].text : "";
    const current = index >= 0 ? lyricsData[index].text : (lyricsData.length ? "♪  Get ready to sing  ♪" : "♪  Import LRC lyrics  ♪");
    const nextEntry = index >= 0 ? lyricsData[index + 1] : lyricsData[0];
    const next = nextEntry ? nextEntry.text : "";
    c.save();
    c.font = "bold 25px Georgia";
    let currentLines = wrapText(c, current, 448).slice(0, 2);
    if (currentLines.length > 1) {
      c.font = "bold 21px Georgia";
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
    layouts.set(index, layout);
    return layout;
  }

  function drawLyricsOverlay(c, seconds, audioTime, lyricsColor, animationStyle, frequencyData, lyricsData = lyricEntries, lyricState = previewLyricState) {
    if (!lyricsData.length && !audioElement.src) return;
    // Advance with the song clock during normal playback; binary-search on start or backward seek.
    let index = lyricState.lastIndex;
    if (index >= 0 && audioTime >= lyricState.lastAudioTime) {
      while (index + 1 < lyricsData.length && lyricsData[index + 1].time <= audioTime) index++;
    } else {
      let low = 0, high = lyricsData.length - 1;
      index = -1;
      while (low <= high) {
        const mid = (low + high) >> 1;
        if (lyricsData[mid].time <= audioTime) { index = mid; low = mid + 1; }
        else high = mid - 1;
      }
    }
    lyricState.lastAudioTime = audioTime;
    if (index !== lyricState.lastIndex) { lyricState.lastIndex = index; lyricState.changedAt = seconds; }
    const layout = getLyricLayout(c, lyricsData, index);
    const transition = Math.max(0, Math.min(1, (seconds - lyricState.changedAt) / (animationStyle === "soft" ? .62 : .42)));
    const eased = 1 - Math.pow(1 - transition, 3);
    const centerX = W / 2;
    const currentLines = layout.currentLines;
    const lineHeight = 29;
    const currentHeight = currentLines.length * lineHeight;
    const currentTop = 486 - currentHeight / 2 + 8;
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

    if (layout.previousLine) {
      c.globalAlpha = .38 * transition;
      c.fillStyle = "#cbd9f8";
      c.font = "italic 15px Georgia";
      c.shadowColor = "#020817";
      c.shadowBlur = 9;
      c.fillText(layout.previousLine, centerX, 430 - (1 - eased) * 22);
    }

    c.globalAlpha = .98;
    const slideY = (1 - eased) * (animationStyle === "soft" ? 17 : 25);
    c.font = currentLines.length > 1 ? "bold 21px Georgia" : "bold 25px Georgia";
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
    const railWidth = 210, railX = centerX - railWidth / 2, railY = 546;
    c.globalAlpha = .72;
    c.shadowBlur = 0;
    c.fillStyle = "rgba(190,210,255,.22)";
    c.fillRect(railX, railY, railWidth, 2);
    c.fillStyle = lyricsColor;
    c.shadowColor = lyricsColor;
    c.shadowBlur = 9;
    c.fillRect(railX, railY, railWidth * lyricProgress, 2);

    if (layout.nextLine) {
      c.globalAlpha = .68;
      c.shadowColor = "#020817";
      c.shadowBlur = 9;
      c.fillStyle = "#e3eaff";
      c.font = "italic 15px Georgia";
      c.fillText(layout.nextLine, centerX, 574 + (1 - eased) * 14);
    }
    c.restore();

    // The equalizer remains in its own lane, below lyrics and above the message.
    const bars = 24, baseY = 634, gap = 5, barWidth = 9;
    c.save();
    c.shadowColor = lyricsColor;
    c.shadowBlur = 10;
    for (let i = 0; i < bars; i++) {
      const bin = frequencyData && frequencyData.length ? Math.min(frequencyData.length - 1, Math.floor(i / bars * frequencyData.length)) : 0;
      const level = frequencyData && frequencyData.length ? frequencyData[bin] / 255 : .12 + Math.abs(Math.sin(seconds * 2.1 + i * .7)) * .18;
      const height = 5 + level * 37;
      const x = centerX - (bars * (barWidth + gap) - gap) / 2 + i * (barWidth + gap);
      c.globalAlpha = .48 + level * .5;
      c.fillStyle = i % 3 === 0 ? "#d9c7ff" : lyricsColor;
      c.beginPath();
      c.roundRect(x, baseY - height, barWidth, height, 4);
      c.fill();
    }
    c.restore();
  }

  function drawGalaxy(target, seconds, recipient, caption, message, fontStyle = "normal", fontAnimation = "none", captionColor = "#fff4d6", renderMode = "full", audioTime = 0, lyricsColor = "#8eeaff", animationStyle = "slide", frequencyData = null, lyricsData = lyricEntries, lyricState = previewLyricState) {
    const c=target;
    c.clearRect(0,0,W,H);
    c.fillStyle="#050817"; c.fillRect(0,0,W,H);
    const cx=W*.5,cy=H*.5,maxR=Math.min(W,H)*.46;
    c.save();
    // Keep the scene and selected GIF steady: no whole-canvas rotation or breathing zoom.
    // Landscape planet GIFs are treated as centered foreground artwork over the Galaxy,
    // preserving their aspect ratio instead of stretching/cropping them to fill portrait video.
    const drawContainedPlanetGif = (source, sourceWidth, sourceHeight) => {
      if (!sourceWidth || !sourceHeight) return;
      const maxGifWidth = W * 0.56;
      const maxGifHeight = H * 0.28;
      const fitScale = Math.min(maxGifWidth / sourceWidth, maxGifHeight / sourceHeight, 1);
      const drawWidth = sourceWidth * fitScale;
      const drawHeight = sourceHeight * fitScale;
      c.drawImage(source, (W - drawWidth) / 2, (H - drawHeight) / 2, drawWidth, drawHeight);
    };
    // Preserve the vivid Galaxy scene as the base layer; the planet GIF sits above it.
    c.drawImage(galaxyBackgrounds[selectedGalaxyDesign] || galaxyBackgrounds.ilocano, 0, 0, W, H);
    // Slowly shifting nebula veils make the entire surrounding cloud field move;
    // the galaxy remains anchored with no camera rotation or zoom.
    drawNebulaFlow(c, seconds, renderMode);

    // GALAXY 1 — match the supplied reference: a tilted, broad spiral disk,
    // luminous ivory-gold core, cyan outer halo, rose/magenta star-forming lanes,
    // and broken dark dust filaments. The disk is fixed; only plasma and knots flow.
    if (selectedGalaxyDesign === "ilocano") {
      const gx = W * .5, gy = H * .465, gr = Math.min(W, H) * .49;
      const tilt = -.16;
      const diskColors = ["#fff7dc", "#ffd59b", "#f4a8c9", "#75dfff", "#3baedc"];
      c.save();
      c.translate(gx, gy);
      c.rotate(tilt);
      c.scale(1, .53);
      c.translate(-gx, -gy);
      c.globalCompositeOperation = "screen";

      // Broad, layered spiral lanes with a soft cyan outer disk and warm inner arms.
      for (let layer = 0; layer < 4; layer++) {
        const radius = gr * (.43 + layer * .055);
        const halo = c.createRadialGradient(gx, gy, gr * .045, gx, gy, radius);
        halo.addColorStop(0, "rgba(255,244,218,.30)");
        halo.addColorStop(.30, layer % 2 ? "rgba(247,151,194,.18)" : "rgba(255,190,126,.20)");
        halo.addColorStop(.68, "rgba(103,211,255,.12)");
        halo.addColorStop(1, "rgba(70,190,255,0)");
        c.globalAlpha = .62 - layer * .10;
        c.fillStyle = halo;
        c.beginPath();
        c.ellipse(gx, gy, radius * 1.30, radius * .70, 0, 0, Math.PI * 2);
        c.fill();
      }

      for (let arm = 0; arm < 2; arm++) {
        for (let strand = 0; strand < 13; strand++) {
          c.beginPath();
          const offset = (strand - 6) * .035;
          for (let n = 0; n <= 112; n++) {
            const t = .12 + n / 112 * Math.PI * 3.18;
            const ripple = Math.sin(t * 3.1 + strand * .8 + seconds * .22) * .018
                         + Math.sin(t * 7.3 - strand) * .008;
            const r = gr * (.075 + offset) * Math.exp(.205 * t) * (1 + ripple);
            const a = t + arm * Math.PI + .30;
            const x = gx + Math.cos(a) * r * 1.20;
            const y = gy + Math.sin(a) * r * .88;
            if (n === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
          const color = diskColors[(strand + arm * 2) % diskColors.length];
          const shimmer = .72 + .28 * Math.sin(seconds * .65 + strand * .7 + arm);
          c.globalAlpha = (strand < 3 ? .17 : .09) * shimmer;
          c.strokeStyle = color;
          c.lineWidth = strand < 2 ? 13 : strand < 6 ? 6 : 2.2;
          c.lineCap = "round";
          c.shadowColor = color;
          c.shadowBlur = strand < 3 ? 15 : 7;
          c.stroke();
        }
      }

      // Fine brown-violet dust cuts across the warm inner disk like the reference.
      c.globalCompositeOperation = "multiply";
      for (let lane = 0; lane < 7; lane++) {
        c.beginPath();
        for (let n = 0; n <= 72; n++) {
          const t = .35 + n / 72 * 5.8;
          const r = gr * (.13 + lane * .012) * Math.exp(.16 * t);
          const a = t + (lane % 2) * Math.PI + .28;
          const x = gx + Math.cos(a) * r * 1.18;
          const y = gy + Math.sin(a) * r * .84 + Math.sin(t * 4 + lane) * 2.1;
          if (n === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.globalAlpha = .12;
        c.strokeStyle = "#492d4c";
        c.lineWidth = 2.5 + (lane % 3);
        c.stroke();
      }
      c.globalCompositeOperation = "screen";

      // Turquoise and rose star-forming knots drift gently along the disk lanes.
      for (let i = 0; i < 62; i++) {
        const arm = i % 2;
        const t = .55 + random(i + 172, 1) * 8.0;
        const r = gr * .105 * Math.exp(.205 * t);
        const a = t + arm * Math.PI + .30;
        const x = gx + Math.cos(a) * r * 1.20;
        const y = gy + Math.sin(a) * r * .88;
        const flicker = .30 + .70 * Math.pow(Math.max(0, Math.sin(seconds * (.7 + random(i, 2) * .65) + i)), 5);
        const color = i % 3 === 0 ? "#ff9acb" : i % 3 === 1 ? "#8ceaff" : "#ffe4bd";
        c.globalAlpha = .20 + flicker * .48;
        c.fillStyle = color;
        c.shadowColor = color;
        c.shadowBlur = 4 + flicker * 12;
        c.beginPath();
        c.arc(x, y, .8 + flicker * 1.6, 0, Math.PI * 2);
        c.fill();
      }

      // Fixed, brilliant ivory nucleus with a soft warm bloom.
      const core = c.createRadialGradient(gx, gy, 1, gx, gy, gr * .18);
      core.addColorStop(0, "rgba(255,255,239,.95)");
      core.addColorStop(.18, "rgba(255,226,180,.62)");
      core.addColorStop(.48, "rgba(255,177,154,.20)");
      core.addColorStop(1, "rgba(255,170,210,0)");
      c.globalAlpha = .92;
      c.fillStyle = core;
      c.beginPath();
      c.ellipse(gx, gy, gr * .20, gr * .105, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Falling foreground diamond dust: slow parallax, individual glints and
    // short luminous tails. Uses elapsed render time, so Preview and MP4 match.
    {
      const count = renderMode === "mobile" ? 16 : 25;
      const palette = galaxyDesignMotion[selectedGalaxyDesign].colors;
      c.save();
      c.globalCompositeOperation = "screen";
      for (let i = 0; i < count; i++) {
        const seed = i * 53.71 + 19;
        const baseX = random(seed, 1) * W;
        const baseY = random(seed, 2) * H;
        const fall = 9 + random(seed, 3) * 18;
        const y = (baseY + seconds * fall) % (H + 30) - 15;
        const x = baseX + Math.sin(seconds * (.18 + random(seed, 4) * .16) + seed) * (5 + random(seed, 5) * 10);
        const pulse = Math.pow(Math.max(0, Math.sin(seconds * (.8 + random(seed, 6) * .8) + seed)), 5);
        const size = 1.1 + random(seed, 7) * 1.4 + pulse * 1.8;
        const color = palette[i % palette.length];
        c.globalAlpha = .18 + pulse * .72;
        c.strokeStyle = color;
        c.fillStyle = color;
        c.shadowColor = color;
        c.shadowBlur = 4 + pulse * 12;
        c.lineWidth = .8;
        c.beginPath();
        c.moveTo(x, y - size * 2.2);
        c.lineTo(x + size * .65, y);
        c.lineTo(x, y + size * 2.2);
        c.lineTo(x - size * .65, y);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(x, y - size * 3.8);
        c.lineTo(x, y - size * 2.1);
        c.stroke();
      }
      c.restore();
    }

    // A selected still-photo background replaces the moving procedural galaxy.
    if (!photoBackgroundImage) {
    // Living Galaxy: fixed spiral structure with luminous waves and dust knots
    // travelling along the arms. The galaxy never spins or zooms.
    {
      const gx = W * 0.5, gy = H * 0.47, gr = Math.min(W,H) * 0.49;
      const motion = galaxyDesignMotion[selectedGalaxyDesign] || galaxyDesignMotion.ilocano;
      const pulse = 0.84 + 0.16 * Math.sin(seconds * motion.pulse);
      c.save();
      c.globalCompositeOperation = "screen";
      for (let arm = 0; arm < motion.arms; arm++) {
        // Follow the selected design's own arm count, pitch and shape.
        const phase = (seconds * motion.speed + arm / motion.arms) % 1;
        // The full spiral arms are already baked into the cached background.
        // Redraw only the moving filaments below; this avoids rebuilding two
        // 260-point glowing paths on every preview/export frame.
        c.globalAlpha = .42 * pulse;

        // Flowing luminous filaments make the spiral visibly alive.
        // Each short trail follows the arm curvature; no full-scene spin.
        for (let k = 0; k < 10; k++) {
          const travel = (phase + k / 10) % 1;
          const t = .35 + travel * Math.PI * 2.85;
          const pointOnArm = (angle) => {
            const rr = gr * .105 * Math.exp(motion.pitch * angle);
            const aa = angle + arm * Math.PI * 2 / motion.arms + motion.twist;
            const asymmetry = selectedGalaxyDesign === "tagalog" ? 1 + .10 * Math.sin(angle * 1.35 + arm) : 1;
            return [gx + Math.cos(aa) * rr * 1.16 * asymmetry, gy + Math.sin(aa) * rr * motion.ellipse];
          };
          const [x, y] = pointOnArm(t);
          const [tailX, tailY] = pointOnArm(Math.max(.20, t - .13));
          const glow = .68 + .32 * Math.sin(seconds * .72 + k * .61 + arm);
          const hue = motion.colors[arm % motion.colors.length];

          c.globalAlpha = .24 + glow * .24;
          c.strokeStyle = hue;
          c.lineWidth = 2.2 + glow * 1.3;
          c.lineCap = "round";
          c.shadowColor = hue;
          c.shadowBlur = 10 + glow * 10;
          c.beginPath();
          c.moveTo(tailX, tailY);
          c.lineTo(x, y);
          c.stroke();

          c.globalAlpha = .48 + glow * .38;
          c.fillStyle = motion.colors[(arm + 1) % motion.colors.length];
          c.shadowBlur = 14 + glow * 12;
          c.beginPath();
          c.arc(x, y, 2.0 + glow * 1.7, 0, Math.PI * 2);
          c.fill();
        }
      }
      // Breathing galactic nucleus: light pulses, but its position and scale stay fixed.
      const coreGlow = c.createRadialGradient(gx,gy,1,gx,gy,gr*.17);
      coreGlow.addColorStop(0,"rgba(255,255,245,.62)");
      coreGlow.addColorStop(.22,"rgba(255,220,245,.28)");
      coreGlow.addColorStop(1,"rgba(120,155,255,0)");
      c.globalAlpha = .82 + .14 * Math.sin(seconds * 0.34);
      c.fillStyle = coreGlow;
      c.beginPath();
      c.ellipse(gx,gy,gr*.20,gr*.14,-.12,0,Math.PI*2);
      c.fill();
      c.restore();
    }
    }
    if (gifBackgroundReady && gifBackgroundFrameCanvas.width > 0) {
      // The WebCodecs path advances decoded frames independently; keep the planet at a fixed size.
      drawContainedPlanetGif(gifBackgroundFrameCanvas, gifBackgroundFrameCanvas.width, gifBackgroundFrameCanvas.height);
    } else if (gifBackgroundReady && gifBackgroundFallbackImage &&
               gifBackgroundFallbackImage.complete && gifBackgroundFallbackImage.naturalWidth > 0) {
      // Compatibility path uses the same proportional sizing as WebCodecs.
      drawContainedPlanetGif(gifBackgroundFallbackImage, gifBackgroundFallbackImage.naturalWidth, gifBackgroundFallbackImage.naturalHeight);
    }

    // Replace all static/procedural Galaxy layers with the selected photo.
    // Animated star glints, diamond sparkles, drifting dust, lyrics and messages
    // are drawn afterward and remain live in both Preview and MP4 export.
    if (photoBackgroundImage) {
      c.save();
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      if (selectedGalaxyDesign === "ilocano") {
        drawRotatingGalaxyPhoto(c, photoBackgroundImage, W, H, seconds);
      } else {
        c.drawImage(photoBackgroundImage, 0, 0, W, H);
      }
      c.restore();
    }

    // Fixed starfield with vivid, individually timed twinkles.
    // Bright stars breathe from pinpoints into crisp four-ray flashes.
    const starCount = renderMode === "mobile" ? 64 : 92;
    const starColors = ["#ffffff", "#8feaff", "#35bfff", "#a78bff", "#e8a4ff", "#ff75c8", "#ff4f9a", "#ffd166", "#fff0a6", "#8dffd8", "#a8ff6e", "#ff9b72", "#c7d7ff", "#f4f7ff"];
    for (let i = 0; i < starCount; i++) {
      const seed = i * 91.73;
      const x = random(seed, 2) * W;
      const y = random(seed, 3) * H;
      const rate = 0.55 + random(seed, 4) * 1.15;
      const wave = 0.5 + 0.5 * Math.sin(seconds * rate + seed * 1.7);
      const flash = Math.pow(wave, 7);
      const radius = 0.35 + random(seed, 5) * 0.8 + flash * 0.95;
      const color = starColors[i % starColors.length];
      c.save();
      c.globalAlpha = 0.22 + wave * 0.38 + flash * 0.38;
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 1.5 + flash * 11;
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.fill();
      if (i % 5 === 0) {
        const ray = 2.2 + flash * (5 + random(seed, 6) * 5);
        c.globalAlpha = 0.12 + flash * 0.78;
        c.strokeStyle = color;
        c.lineWidth = 0.45 + flash * 0.55;
        c.beginPath();
        c.moveTo(x - ray, y); c.lineTo(x + ray, y);
        c.moveTo(x, y - ray); c.lineTo(x, y + ray);
        c.stroke();
      }
      c.restore();
    }
    c.globalAlpha = 1;

    // Individually pulsing diamond sparkles: crisp jewel flashes, not a particle storm.
    const sparkleCount = renderMode === "mobile" ? 13 : 20;
    const sparklePalette = galaxyDesignMotion[selectedGalaxyDesign].colors;
    for (let i = 0; i < sparkleCount; i++) {
      const seed = i * 137.31 + 41;
      const x = random(seed, 1) * W;
      const y = random(seed, 2) * H;
      const pulse = Math.pow(Math.max(0, Math.sin(seconds * (.65 + random(seed, 3) * .65) + seed)), 7);
      const size = 1.1 + random(seed, 4) * 1.5 + pulse * 2.1;
      const color = sparklePalette[i % sparklePalette.length];
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.globalAlpha = .16 + pulse * .82;
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 5 + pulse * 17;
      c.fillRect(-size * .34, -size * 2.3, size * .68, size * 4.6);
      c.fillRect(-size * 2.3, -size * .34, size * 4.6, size * .68);
      c.restore();
    }
    c.globalAlpha = 1;

    // A few faint foreground stars add depth without crossing the galaxy like comets.
    const accentCount = renderMode === "mobile" ? 3 : 5;
    for (let i = 0; i < accentCount; i++) {
      const seed = i * 47.19 + 13;
      const x = random(seed, 1) * W;
      const y = random(seed, 2) * H;
      const pulse = Math.pow(Math.max(0, Math.sin(seconds * 0.32 + seed)), 5);
      const radius = 0.8 + random(seed, 3) * 0.65;
      c.globalAlpha = 0.3 + pulse * 0.45;
      c.fillStyle = i % 3 === 0 ? "#ffe5bf" : "#cdeaff";
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // A restrained field of drifting interstellar dust replaces some of the
    // old fixed twinkles. Fewer total points, slow parallax, and no heavy blur.
    const dustCount = renderMode === "mobile" ? 12 : 18;
    for (let i = 0; i < dustCount; i++) {
      const seed = i * 63.17 + 29;
      const baseX = random(seed, 1) * W;
      const baseY = random(seed, 2) * H;
      const speed = .018 + random(seed, 3) * .026;
      const phase = seed * .17;
      const x = baseX + Math.sin(seconds * speed + phase) * 5.5;
      const y = baseY + Math.cos(seconds * speed * .76 + phase) * 7;
      const pulse = .5 + .5 * Math.sin(seconds * (.24 + random(seed, 4) * .22) + phase);
      const radius = .45 + random(seed, 5) * .75;
      c.globalAlpha = .10 + pulse * .22;
      c.strokeStyle = i % 4 === 0 ? "#f5c9e8" : (i % 3 === 0 ? "#9eeaff" : "#c8d8ff");
      c.lineWidth = .55 + radius * .25;
      c.beginPath();
      c.moveTo(x - .9, y - .5);
      c.lineTo(x + .9, y + .5);
      c.stroke();
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // Live comet field: several independent paths cross the scene in different
    // directions. Time-based positions keep Preview and MP4 frame-for-frame aligned.
    {
      const cometPalette = ["#9feaff", "#ff9edc", "#ffd88a", "#c8b7ff"];
      const cometCount = renderMode === "mobile" ? 3 : 4;
      c.save();
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < cometCount; i++) {
        const seed = i * 31.73 + 17;
        const duration = 8.5 + random(seed, 1) * 4.5;
        const progress = ((seconds / duration) + random(seed, 2)) % 1;
        const direction = i % 4;
        let sx, sy, ex, ey;
        if (direction === 0) { sx = -W * .12; sy = H * (.16 + random(seed, 3) * .42); ex = W * 1.12; ey = sy + H * (.20 + random(seed, 4) * .20); }
        else if (direction === 1) { sx = W * (.12 + random(seed, 3) * .42); sy = H * 1.12; ex = sx + W * (.20 + random(seed, 4) * .22); ey = -H * .12; }
        else if (direction === 2) { sx = W * 1.12; sy = H * (.24 + random(seed, 3) * .36); ex = -W * .12; ey = sy - H * (.16 + random(seed, 4) * .20); }
        else { sx = W * (.58 + random(seed, 3) * .28); sy = -H * .12; ex = sx - W * (.18 + random(seed, 4) * .20); ey = H * 1.12; }
        const x = sx + (ex - sx) * progress;
        const y = sy + (ey - sy) * progress;
        const dx = ex - sx, dy = ey - sy;
        const length = Math.hypot(dx, dy) || 1;
        const ux = dx / length, uy = dy / length;
        const tail = 24 + random(seed, 5) * 22;
        const tx = x - ux * tail, ty = y - uy * tail;
        const fade = Math.min(1, progress * 7, (1 - progress) * 7);
        const color = cometPalette[i % cometPalette.length];
        const gradient = c.createLinearGradient(tx, ty, x, y);
        gradient.addColorStop(0, "rgba(255,255,255,0)");
        gradient.addColorStop(.55, color);
        gradient.addColorStop(1, "#ffffff");
        c.globalAlpha = .78 * fade;
        c.strokeStyle = gradient;
        c.lineWidth = 1.1 + random(seed, 6) * 1.1;
        c.lineCap = "round";
        c.shadowColor = color;
        c.shadowBlur = 9;
        c.beginPath();
        c.moveTo(tx, ty);
        c.lineTo(x, y);
        c.stroke();
        c.globalAlpha = fade;
        c.fillStyle = "#ffffff";
        c.shadowColor = color;
        c.shadowBlur = 13;
        c.beginPath();
        c.arc(x, y, 1.5 + random(seed, 7) * 1.1, 0, Math.PI * 2);
        c.fill();
        // Tiny cross flare at the comet head.
        c.globalAlpha = .55 * fade;
        c.lineWidth = .65;
        c.beginPath();
        c.moveTo(x - 4, y); c.lineTo(x + 4, y);
        c.moveTo(x, y - 4); c.lineTo(x, y + 4);
        c.stroke();
      }
      c.restore();
    }

    c.textAlign="center";c.shadowColor="#080817";c.shadowBlur=14;
    c.fillStyle="#e5ddff";c.font="bold 27px Georgia";
    c.fillText("GALAXY BIG BANG",270,53);
    c.font="italic 17px Georgia";c.fillText("A UNIVERSE OF POSSIBILITIES",270,83);
    c.shadowBlur=0;

    drawLyricsOverlay(c, seconds, audioTime, lyricsColor, animationStyle, frequencyData, lyricsData, lyricState);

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
      c.translate(270, 780 + lift);
      c.scale(pulse, pulse);
      c.translate(-270, -780);
      // Fully transparent message overlay: no panel fill or border covers the galaxy.
      c.textAlign = "center";
      c.shadowColor = "#10132f";
      c.shadowBlur = 9;
      const shimmer = .72 + Math.sin(seconds * 3.1) * .18;
      c.fillStyle = "rgba(210,232,255," + shimmer + ")";
      c.font = "bold 13px Georgia";
      c.fillText("✦  A MESSAGE AMONG THE STARS  ✦", 270, 675);

      const captionText = (caption || "With Love").slice(0, 32);
      const graffiti = fontStyle === "graffiti";
      const bounce = graffiti && fontAnimation === "bounce" ? Math.sin(seconds * 5.2) * 5 : 0;
      const neonPulse = graffiti && fontAnimation === "neon" ? .55 + Math.abs(Math.sin(seconds * 3.4)) * .9 : 1;
      c.save();
      c.translate(270, 718 + bounce);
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
      c.fillText(recipient.slice(0, 30), 270, 752);

      c.fillStyle = "#ffffff";
      c.font = "17px Georgia";
      wrapText(c, message, 416).slice(0, 4).forEach((line, i) => c.fillText(line, 270, 790 + i * 23));

      c.shadowColor = "#c9b7ff";
      c.shadowBlur = 12;
      c.fillStyle = "#e2d3ff";
      c.font = "italic 16px Georgia";
      c.fillText("With love, always  ♥", 270, 887);
      c.shadowBlur = 0;

      // Small animated orbit sparkles decorate the message card.
      for (let i = 0; i < 6; i++) {
        const a = seconds * (.7 + i * .035) + i * Math.PI / 3;
        const x = 270 + Math.cos(a) * 222;
        const y = 780 + Math.sin(a) * 116;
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

  let lastPreviewAnalyserUpdate = -Infinity;
  function previewLoop(now){
    if(!paused){
      const recipient=document.getElementById("recipient").value.trim()||"Someone Special";
      const caption=captionInput.value.trim()||"With Love";
      const message=messageInput.value.trim()||"May your universe always shine with hope, love, and endless possibilities.";
      if (audioAnalyser && audioFrequencyData && now - lastPreviewAnalyserUpdate >= 1000 / 30) {
        audioAnalyser.getByteFrequencyData(audioFrequencyData);
        lastPreviewAnalyserUpdate = now;
      }
      drawGalaxy(ctx,(now-previewStart)/1000,recipient,caption,message,fontStyleInput.value,fontAnimationInput.value,captionColorInput.value,previewModeQuery.matches?"mobile":"full",audioElement.currentTime||0,lyricsColorInput.value,lyricsAnimationInput.value,audioFrequencyData);
    }
    animationFrame=requestAnimationFrame(previewLoop);
  }
  animationFrame=requestAnimationFrame(previewLoop);

  pauseBtn.addEventListener("click",()=>{paused=true;pauseBtn.hidden=true;resumeBtn.hidden=false;});
  resumeBtn.addEventListener("click",()=>{paused=false;previewStart=performance.now();pauseBtn.hidden=false;resumeBtn.hidden=true;});

  const withTimeout = (promise, ms, label) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(label + " timed out after " + Math.round(ms / 1000) + " seconds.")), ms))
  ]);

  exportBtn.addEventListener("click",async()=>{
    if(exportBtn.disabled)return;
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){
      status.textContent="This browser does not support video recording.";return;
    }
    exportBtn.disabled=true;progressBar.style.width="0%";
    // Preview remains live; export renders to its own canvas and owns its lyric timing state.
    const previewWasPaused = paused;
    const exportLyricState = { lastIndex: -1, changedAt: 0, lastAudioTime: -1 };
    const mobile=window.matchMedia("(max-width:600px), (pointer:coarse)").matches;
    const outW=mobile?720:1080,outH=mobile?1280:1920,scale=outW/W;
    const render=document.createElement("canvas");render.width=outW;render.height=outH;
    // Keep the capture source in the rendered document. Chromium may throttle
    // captureStream frames from a detached canvas, producing only a few frames.
    render.setAttribute("aria-hidden","true");
    render.style.cssText="position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1;";
    document.body.appendChild(render);
    const rctx=render.getContext("2d");rctx.scale(scale,scale);
    const recipient=document.getElementById("recipient").value.trim()||"Someone Special";
    const caption=captionInput.value.trim()||"With Love";
    const message=messageInput.value.trim()||"May your universe always shine with hope, love, and endless possibilities.";
    const selectedFontStyle=fontStyleInput.value;
    const selectedFontAnimation=fontAnimationInput.value;
    const selectedCaptionColor=captionColorInput.value;
    let stream=null,recorder=null,ffmpeg=null,videoTrack=null;
    const exportLyrics = lyricEntries.map(entry => ({time:entry.time,text:entry.text}));
    const exportLyricsColor = lyricsColorInput.value;
    const exportLyricsAnimation = lyricsAnimationInput.value;
    const hasAudio = Boolean(audioElement.src);
    let exportDurationMs = 15000;

    try{
      if (hasAudio) {
        if (audioElement.readyState < 1) {
          await new Promise((resolve, reject) => {
            const ready = () => { cleanup(); resolve(); };
            const failed = () => { cleanup(); reject(new Error("The selected audio file could not be loaded.")); };
            const cleanup = () => { audioElement.removeEventListener("loadedmetadata", ready); audioElement.removeEventListener("error", failed); };
            audioElement.addEventListener("loadedmetadata", ready, {once:true});
            audioElement.addEventListener("error", failed, {once:true});
          });
        }
        if (Number.isFinite(audioElement.duration) && audioElement.duration > 0) exportDurationMs = audioElement.duration * 1000;
      }
      exportLyricState.lastIndex = -1;
      exportLyricState.changedAt = 0;
      exportLyricState.lastAudioTime = -1;
      status.textContent="Preparing your "+(mobile?"720p mobile":"1080p")+" Galaxy video...";
      if (selectedFontStyle === "graffiti") {
        await ensureGraffitiFont();
        if (document.fonts) await document.fonts.ready;
      }
      // Paint a real first frame before opening the capture track. Some
      // Chromium builds do not emit a frame when captureStream(0) is created
      // against a still-blank offscreen canvas.
      drawGalaxy(rctx,0,recipient,caption,message,selectedFontStyle,selectedFontAnimation,selectedCaptionColor,mobile?"mobile":"full",0,exportLyricsColor,exportLyricsAnimation,audioFrequencyData,exportLyrics,exportLyricState);
      // The canvas is already painted above. Use the browser's timed
      // capture path so slow devices still receive regular video timestamps.
      stream=render.captureStream(30);
      videoTrack=stream.getVideoTracks()[0];
      if (!videoTrack || videoTrack.readyState !== "live") {
        throw new Error("Galaxy video capture track did not start.");
      }
      if (hasAudio) {
        ensureAudioGraph();
        await audioContext.resume();
        audioElement.pause();
        audioElement.currentTime = 0;
        audioDestination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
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
      if (hasAudio) await audioElement.play();
      const start=performance.now();
      let lastExportAnalyserUpdate = -Infinity;
      await new Promise(resolve=>{
        function frame(now){
          const elapsed=now-start;
          if (audioAnalyser && audioFrequencyData && now - lastExportAnalyserUpdate >= 1000 / 30) {
            audioAnalyser.getByteFrequencyData(audioFrequencyData);
            lastExportAnalyserUpdate = now;
          }
          const songTime = hasAudio ? audioElement.currentTime : elapsed / 1000;
          drawGalaxy(rctx,elapsed/1000,recipient,caption,message,selectedFontStyle,selectedFontAnimation,selectedCaptionColor,mobile?"mobile":"full",songTime,exportLyricsColor,exportLyricsAnimation,audioFrequencyData,exportLyrics,exportLyricState);
          progressBar.style.width=Math.min(65,Math.round(elapsed/exportDurationMs*6500)/100)+"%";
          if(elapsed<exportDurationMs&&recorder.state==="recording")requestAnimationFrame(frame);
          else if(recorder.state==="recording"){
            if(hasAudio)audioElement.pause();
            // Flush the final encoded media segment before stopping.
            if(typeof recorder.requestData==="function")recorder.requestData();
            recorder.stop();
            resolve();
          }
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
      await withTimeout(ffmpeg.load({
        coreURL:base+"ffmpeg-core-esm.js",
        wasmURL:base+"ffmpeg-core-esm.wasm",
        classWorkerURL:base+"814.ffmpeg.js"
      }), 90000, "FFmpeg engine loading");
      status.textContent="Converting Galaxy animation to MP4...";
      await ffmpeg.writeFile("galaxy-input.webm",await fetchFile(webmBlob));
      // Mobile WebAssembly encoding is substantially slower than desktop.
      // Use two encoder threads and a mobile-friendly bitrate, while allowing
      // long songs enough time to finish instead of failing at three minutes.
      const encodeBitrate = mobile ? "2800k" : "4500k";
      const encodeMaxrate = mobile ? "3500k" : "5500k";
      const encodeBufsize = mobile ? "5600k" : "9000k";
      await withTimeout(ffmpeg.exec(["-i","galaxy-input.webm","-map","0:v:0","-map","0:a?","-c:v","mpeg4","-b:v",encodeBitrate,"-maxrate",encodeMaxrate,"-bufsize",encodeBufsize,"-threads","2","-r","30","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-movflags","+faststart","Galaxy-Big-Bang-Love-Note.mp4"]), 600000, "MP4 encoding");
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
      if(hasAudio)audioElement.pause();
      if(stream)stream.getTracks().forEach(track=>track.stop());
      if(render&&render.isConnected)render.remove();
      if(ffmpeg){try{ffmpeg.terminate();}catch(e){}}
      paused = previewWasPaused;
      exportBtn.disabled=false;
    }
  });
})();