# Asuncion Family — Happy New Year 2027

A lightweight, pre-rendered New Year greeting video project. The animation is rendered to numbered PNG frames first, then FFmpeg encodes the frames into an MP4. Playback does not depend on live canvas effects, so the finished video should play smoothly on ordinary phones.

## Target
- Portrait 9:16 video, 720 × 1280
- 24 FPS, 12 seconds
- H.264 MP4, AAC-compatible silent video (add music separately if desired)
- Gold title, 2027 clock motif, red Asuncion Family ribbon, fireworks, sparkles and confetti

## Termux setup

```bash
pkg update -y
pkg install -y python ffmpeg
python -m pip install --upgrade pillow
```

Download/clone this branch, then run:

```bash
cd Asuncion-New-Year-2027
python render.py
```

The script writes frames to `frames/` and the finished video to `Asuncion_Family_Happy_New_Year_2027.mp4`.

## Notes
- This project is isolated on the `asuncion-family-2027` branch.
- It does not change the Galaxy studio's `main` branch or Temple Glow Player.
- First render may take a while because all frames are generated before encoding.
- If playback is smooth but rendering takes time, that is expected: rendering speed and playback smoothness are different.
