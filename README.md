<div align="center">
  <img src="assets/images/brand/splash-logo.png" alt="Octave app icon: a record on a turntable" width="128" />

  <h1>Octave</h1>

  <p>A music player for the songs you already have. Change the pitch, tempo and EQ, loop any section, and follow along with synced lyrics.</p>
</div>

Octave plays audio files you import from your phone. There's no account and no streaming catalog. It's built with Expo and React Native, and it's in active development for iOS.

You can build it yourself and use it for free. A store release is planned for everyone else.

## Features

**Playback**

- Change pitch and tempo separately: tempo from 0.5× to 1.5×, pitch by up to 12 semitones either way
- 7-band equalizer (±12 dB) with presets for bass, vocals, treble and loudness
- A–B loop: mark a start and an end on the seek bar, then drag either point or the whole section
- Queue, shuffle, repeat, and skip buttons you can set to 5, 10, 15 or 30 seconds
- Background playback with lock screen and Control Center controls

**Library**

- Import from Files, or share songs to Octave from another app
- Title, artist, album and cover are read from the file's tags, or from an `Artist - Title` file name
- Edit a song's title, artist and artwork
- Search, sort and mark favorites

**Lyrics and video (Octave Pro)**

- Synced lyrics from [LRCLIB](https://lrclib.net), found automatically or searched by hand
- Upload LRC, SRT, WebVTT or plain text lyrics, or write your own in the Notepad
- Sync Studio: play the song and tap as each line starts to time it yourself
- Share a video to Octave to use it as a song, and switch between the cover and the video

## Getting started

You need:

- A Mac with Xcode (developed with Xcode 27.3)
- Node.js 22.13 or later in the 22 line, 24.3 or later in the 24 line, or 26 and up

```bash
git clone https://github.com/samueludobong/Octave.git
cd Octave
npm install
npm run ios
```

The first build takes a while, because it generates the `ios` folder and compiles the native code. After that, `npm start` is enough unless native code or dependencies change.

Octave uses its own native module and a patched audio library, so **it doesn't run in Expo Go**.

Octave Pro is unlocked in development builds. A switch at the bottom of Settings turns it off, to see the app without Pro.

### Put it on your iPhone

1. In `app.json`, change `ios.bundleIdentifier` to an ID of your own, such as `com.yourname.octave`.
2. Connect your iPhone and run:

   ```bash
   npx expo prebuild --platform ios --clean
   npx expo run:ios --device --configuration Release
   ```

If signing fails, open `ios/Octave.xcworkspace` in Xcode and pick your team for both the `Octave` and `expo-sharing-extension` targets, then run the second command again.

A Release build works without your Mac. With a free Apple account, it stops opening after seven days and has to be installed again.

### Checks

Run the app once first, so Expo can generate the type files that the type check needs.

```bash
npx tsc --noEmit
npm run lint
```

## How it works

| Path | What's there |
| --- | --- |
| `src/app` | Screens and navigation, using [Expo Router](https://docs.expo.dev/router/introduction/) |
| `src/audio` | The audio engine, and the lock screen controls |
| `src/context` | Shared state: library, player, sound settings and playback position |
| `src/data` | Importing, storage, lyrics and purchases |
| `src/components` | Interface components, grouped by screen |
| `modules/octave-video` | Swift module that takes the sound out of a video and keeps its picture in step with the song |
| `plugins` | Config plugin that names Octave in the iOS share sheet |
| `patches` | Changes to `react-native-audio-api`, applied by `npm install` |

Each song goes through pitch and tempo, then a preamp, then the equalizer. The preamp lowers the volume by the largest EQ boost so that boosted bands don't distort. On iOS, the patch replaces the audio library's time-stretching with Apple's own, which sounds better on full mixes.

The `ios` and `android` folders are generated and not in the repo. Change native settings in `app.json` or a config plugin instead.

## Privacy

Songs, videos, covers and lyrics are stored on the phone. To find lyrics, Octave sends LRCLIB the song's title, artist, album and length, or whatever you type into lyrics search. Purchases go through the app store.

## Current limits

- Playlists and Exports are placeholder tabs for now.
- Songs can be up to 20 minutes long, because each one is decoded into memory to play.
- Video works on iOS only.
- Android and web have some code in place, but neither is supported yet.

## Credits

The interface is inspired by the work of Max Makarov on Dribbble.

Built with:

[Expo](https://expo.dev) · [React Native](https://reactnative.dev) · [react-native-audio-api](https://github.com/software-mansion/react-native-audio-api) · [Reanimated](https://github.com/software-mansion/react-native-reanimated) · [music-metadata](https://github.com/Borewit/music-metadata) · [LRCLIB](https://lrclib.net)

## License

© 2026 Samuel Udobong. You're free to build Octave, change it and run it on your own devices for personal use. Selling it, or publishing it anywhere, including the app stores, needs permission.

That makes the code public, but not open source. See [LICENSE](LICENSE) for the full terms, and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the parts that belong to others.
