# Asuncion Family — Happy New Year 2027

A cinematic, pre-rendered New Year greeting video. Python renders the animation into numbered PNG frames, then FFmpeg encodes the frames into an MP4. The finished video includes a separate synchronized fireworks sound-effects track, so playback does not depend on live canvas effects.

## Current render specifications

- Portrait 9:16 video, 720 × 1280
- 24 FPS, 15 seconds
- H.264 video (yuv420p) with AAC fireworks audio
- Luminous electric-blue background with cyan atmospheric glow
- Animated multicolor calligraphy for **ASUNCION** and animated **FAMILY** lettering
- Colorful illuminated skyline and clock motif
- Realistic layered fireworks, trails, bursts, sparks and a gold finale
- Synchronized fireworks sound effects
- Animated rotating couple and family name captions, shown one at a time:
  - Philip & Jennifer ♥ James
  - Jeff & Larnz ♥♥
  - Kenneth & Joy ♥ Hannah ♥
  - Febe ♥♥♥ Arsenia
- Animated captions, shimmer, glow and confetti

## Requirements

- Python 3
- FFmpeg
- Pillow

## Termux setup

```bash
pkg update -y
pkg install -y python ffmpeg
python -m pip install --upgrade pillow
```

Clone or download this branch, then run:

```bash
cd Asuncion-New-Year-2027
python render.py
```

The script renders PNG frames into `frames/`, creates the fireworks sound-effects track, and writes the finished video to:

`Asuncion_Family_Happy_New_Year_2027.mp4`

## Notes

- This project is isolated on the `asuncion-family-2027` branch.
- It does not change the Galaxy studio's `main` branch or Temple Glow Player.
- The first render can take several minutes because all frames are generated before MP4 encoding.
- Rendering speed and finished-video playback smoothness are different: the pre-rendered MP4 is designed for smooth playback on ordinary phones.
- The sound track currently contains synchronized fireworks effects; add or mix in a separate music track if desired.


## Fontilar and Resurrection heading
The animated title places `Fontilar & Resurrection` above the original `Asuncion` calligraphy and `F A M I L Y` line. The original Asuncion calligraphy color treatment is preserved while the lockup is moved lower.
