# Galaxy Big Bang Studio — Android WebView APK

This is a lightweight Android WebView wrapper for the deployed Galaxy Big Bang Studio website. It keeps the web app and MP4 encoder unchanged.

## Build

From this directory with JDK 17 and Gradle 8.9:

```sh
gradle assembleDebug
```

APK output: `app/build/outputs/apk/debug/app-debug.apk`

The app requires an internet connection. The WebView enables JavaScript, DOM storage, media playback, and Android document-picker access for MP3/audio and LRC imports. This first build is for device testing and is not a Play Store release.
