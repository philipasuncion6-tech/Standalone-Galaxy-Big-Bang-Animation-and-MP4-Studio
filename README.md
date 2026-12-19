# Standalone Galaxy Big Bang Animation and MP4 Studio

A dedicated, independent Galaxy Big Bang animation and MP4 creation studio.

## Features
- Animated spiral galaxy preview with nebula clouds, stars, cosmic dust, shooting stars and comets.
- MP4 background picker: built-in Autumn Tree Love Notes background plus a phone-storage MP4 picker.
- Muted looping background video composited into the live canvas and MP4 export.
- Recipient and personal message fields.
- Karaoke audio and timed LRC lyrics.
- 15-second portrait MP4 export (or the selected audio duration).
- 720p export profile on mobile and 1080p on larger screens.
- Separate codebase from Autumn Tree Love Note Studio.

## Run
Open `index.html` through GitHub Pages or a local web server. MP4 conversion requires an internet connection to load FFmpeg.wasm and its core assets.

## Built-in background asset
Place `AUTUMN_TREE_LOVE_NOTES_Toyang_5_Realistic_Leaves.mp4` in the repository `assets/` folder. The UI loads this as the default. If it is absent, the Galaxy remains usable and the optional phone MP4 picker still works.

## Project isolation
This feature is developed on `feature/mp4-background-picker`; the approved `main` branch is not modified. No Autumn Tree theme or application JavaScript is imported.
