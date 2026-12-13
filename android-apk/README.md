# Galaxy Big Bang Studio — Native Hybrid Android App

This Android application packages the Galaxy Studio interface and renderer inside the APK and serves those assets locally through AndroidX WebKit's secure app-asset origin. The default **Offline Studio** opens bundled app resources; **Online Studio** opens the live GitHub Pages version.

## Offline capabilities targeted
- Galaxy animation preview and personalization.
- Local MP3/audio and LRC import through Android's document picker.
- Timed lyrics and audio playback.
- MP4 export using FFmpeg resources bundled into the APK by the CI workflow.

## Build
The GitHub Actions workflow installs pinned FFmpeg packages, copies their UMD/ESM runtime files into the Android assets folder, and builds the debug APK.

For local builds, run the same vendor-bundling commands from the workflow before:

```sh
cd android-apk
gradle assembleDebug
```

This is a device-test build. Verify MP3/LRC import and MP4 saving on the target Android device before treating every offline feature as confirmed.
