# Sssnake · נחששש

An offline math adventure for Android tablets and phones. Steer a growing snake through ten connected zones, compare numbers to pick your next bite, and beat a boss every 100 levels. Play in English or Hebrew, with separate profiles and progress saved on the device.

**[Play in your browser](https://leavoa.github.io/sssnake/)** · No installation or account needed. Progress is saved in this browser, separately from the Android app.

**[Download Sssnake.apk](https://github.com/LeavOA/sssnake/releases/latest/download/Sssnake.apk)** · Android 6.0 or newer · [All releases](https://github.com/LeavOA/sssnake/releases)
 
Scan with your phone or tablet to download the latest APK. No GitHub account needed.
 
<a href="https://github.com/LeavOA/sssnake/releases/latest/download/Sssnake.apk"><img src="screenshots/download.png" width="245" alt="QR code to download the latest Sssnake APK"></a>

| Choose a player | Chase a Bolt bunny |
| --- | --- |
| ![Two player profiles and a new player card on a landscape tablet](screenshots/profiles.png) | ![A level 2 snake approaching a speed pad and a level 1 golden bunny](screenshots/chase.png) |

## Play

Open **Sssnake.apk** on your device. If Android asks, allow your browser or file manager to install the app. To update, scan the same code and open the new APK.

- Touch anywhere and drag to steer. Eat numbers equal to or smaller than yours. Bigger snakes may chase you, but they tire out.
- Ride a speed pad to catch a golden bunny. Collect treasure on spike pads while the spikes are down. Hold **Jump** to glide.
- Keep chasing blue Pace birds. They match your speed, even during a sprint, until they tire out and stop to catch their breath.
- Boss questions appear in large type. With sound effects on, Android reads them aloud if an offline voice is installed for the selected language. If necessary, download English or Hebrew voice data in Android’s text-to-speech settings. Browser speech depends on available voices.
- Defeat a boss to unlock its skin. Choose **New game** on your profile to start at level 1 with an unlocked skin. Your records and collection carry over.

## Run locally

Serve `web/` with a static server, for example `python3 -m http.server 8080 --directory web`, then open <http://localhost:8080/>. Use touch or a mouse, or steer with the arrow keys, sprint with left Shift and jump with Space.

Run `node tests/game.mjs` with Node.js 20 or later. To build locally, install JDK 17+, `zip`, Android SDK platform 35 and build-tools 35.0.0. Set `ANDROID_HOME` to the SDK directory and run `./build.sh`.

## Publish an update

GitHub Pages automatically publishes changes to `web/` on `main` after the game tests pass. To release a new Android build:

1. Increase `android:versionCode` and set `android:versionName` in `android/AndroidManifest.xml`. Push the tested commit to `main`.
2. Tag that commit with `v` followed by the version name, for example `git tag v1.3 && git push origin v1.3` for version `1.3`.
3. [GitHub Actions](https://github.com/LeavOA/sssnake/actions/workflows/android.yml) runs the game tests, checks the tag, signs and verifies the APK, then publishes it with `Sssnake.apk.sha256`. To check a download, run `sha256sum -c Sssnake.apk.sha256` alongside the APK.

Signing uses the Actions secrets `SSSNAKE_KEYSTORE_BASE64` (base64-encoded PKCS#12 keystore) and `SSSNAKE_STORE_PASSWORD`. Keep a secure backup of both outside the repository. Android updates require the same signing key.

## License

Sssnake’s original code and artwork are licensed under the [GNU General Public License, version 3 only](LICENSE) (`GPL-3.0-only`). The game is distributed without warranty. If you redistribute the APK, make the corresponding source available to recipients under GPLv3.

The bundled [Fredoka](web/art/Fredoka-LICENSE.txt) and [Rubik](web/art/Rubik-LICENSE.txt) fonts retain their SIL Open Font License 1.1 terms. The [Microsoft emoji](web/art/emoji-LICENSE.txt) retain their MIT license.
