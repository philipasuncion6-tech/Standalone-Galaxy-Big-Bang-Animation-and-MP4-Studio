# Caption Slide Studio — First Prototype

Android prototype for manual caption overlays on MP4 backgrounds.

## First attempt includes
- Pick an MP4 from device storage and preview it in a looping video canvas.
- Type a caption manually.
- Choose font style, text color, and a basic entrance/pulse animation.
- Add captions to a simple in-memory slide list.

## Not implemented yet
- Persistent project save/load.
- Editable slide timeline and per-slide duration.
- MP4 rendering/export with caption layers.
- Bundled default background video. The user-provided 30-second MP4 will be added as the default asset in a later build after its binary can be included.

Build with Android Gradle Plugin 8.7.3, JDK 17, compile SDK 35.
