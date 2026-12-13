# Standalone Galaxy Big Bang Animation and MP4 Studio

A dedicated, independent Galaxy Big Bang animation and MP4 creation studio.

## Features
- Animated spiral galaxy preview with nebula clouds, stars, cosmic dust, shooting stars and comets.
- Recipient and personal message fields.
- 15-second portrait MP4 export.
- 720p export profile on mobile and 1080p on larger screens.
- Separate codebase from Autumn Tree Love Note Studio.

## Run
Open `index.html` through GitHub Pages or a local web server. MP4 conversion requires an internet connection to load FFmpeg.wasm and its core assets.

## Project isolation
This repository contains its own Galaxy interface, preview animation and MP4 renderer. The FFmpeg core binaries are temporarily loaded from the existing Autumn Tree public asset path; no Autumn Tree theme or application JavaScript is imported.
