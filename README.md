# Sssnake · נחששש

An offline math adventure for Android tablets and phones. Steer a growing snake through ten stages in one arena, compare numbers to pick your next bite, and beat a boss every 100 levels. Play in English or Hebrew, with separate profiles and progress saved on the device.

**[Play in your browser](https://leavoa.github.io/sssnake/)** · No installation or account needed. Progress is saved in this browser, separately from the Android app.

**[Download Sssnake.apk](https://github.com/LeavOA/sssnake/releases/latest/download/Sssnake.apk)** · Android 6.0 or newer · [All releases](https://github.com/LeavOA/sssnake/releases)
 
Scan with your phone or tablet to download the latest APK. No GitHub account needed.
 
<a href="https://github.com/LeavOA/sssnake/releases/latest/download/Sssnake.apk"><img src="screenshots/download.png" width="245" alt="QR code to download the latest Sssnake APK"></a>

| Choose a player | Chase a Pace Bird | Meet the wildlife |
| --- | --- | --- |
| ![Two player profiles on a tablet](https://leavoa.github.io/sssnake/screenshots/profiles.png) | ![Chasing a blue Pace Bird in Buttercup Bowl](https://leavoa.github.io/sssnake/screenshots/chase.png) | ![The Dragon Peak wildlife guide](https://leavoa.github.io/sssnake/screenshots/wildlife.png) |

## How the chase got more interesting

In the first version, you could point the snake straight ahead and eat almost everything in its path. We spread the food out, then found we’d gone too far: now there was plenty of room to turn, but too little to chase.

The turning point was a little blue bird. It runs exactly as fast as you do. Sprint, and it sprints too. But stick with it through the turns and you’ll see it start to pant. **You catch it by being persistent, not by being faster.**

That idea shaped the rest of the game. Each creature gives you something to figure out. A firefly you can’t outrun might cross the same spot twice. A squirrel that glides away from you might be about to fly back over your tail. As you explore, familiar animals learn new tricks.

The numbers give you choices, too. Do you spend your **2×** on a nearby apple, or save it for a tricky **+12** catch? Land that catch and you’ll see and hear **2 × 12 = 24**. Grow enough and even the snake that chased you becomes food.

## Play

Open **Sssnake.apk** on your device. If Android asks, allow your browser or file manager to install the app. Install over an older copy without uninstalling it to keep your saved games.

From version 1.6, open **Settings → Check for updates** on Android. The game checks GitHub only when asked. Choose **Download** to get a newer release. Sssnake checks the APK’s SHA-256, app identity, version and signing certificate. If Android asks, allow installs from Sssnake, return to the game and confirm the update in the system installer. You can turn that permission off again afterwards. Profiles and scores stay on the device.

- Touch anywhere and drag to steer. Lift your finger and the snake keeps going. In **Settings**, choose English or Hebrew and put **Sprint** and **Jump** on either side.
- Eat numbers equal to or smaller than yours. The gold **+** shows how much you’ll grow. Match a hunter’s number and it turns and flees!
- Watch your tail! Crossing it cuts off the part beyond the bite. If you lose length, circle back quickly to recover some of it as gold.
- Open **How to play** to browse each zone’s wildlife. Cut across a firefly’s figure eight, tease a mouse out of successive holes, or jump to intercept a gliding squirrel before it doubles back.
- **2×** and **3×** replace each other. Your next catch reveals the multiplication fact at the top of the screen and reads it aloud when sound effects are on.
- Watch for the marked attack path. Only one foe can attack at once. A well-timed turn, jump or sprint can save you.
- Ride a speed pad to catch a golden bunny. Collect treasure on spike pads while the spikes are down. Hold **Jump** to glide.
- Boss questions appear in large type. Turn on **Sound effects** to hear the questions and a short cheer for each correct answer, in English or Hebrew. No device speech engine or voice download is needed.
- Beat a boss to unlock its skin. The arena changes around you, with new scenery and wildlife. Its outer wall stays put. Beat the tenth boss to celebrate and unlock free roam.
- Beat the Black Dragon to see your time and every type of catch, then keep exploring or go home. Tap the trophy to see this device’s 20 fastest adventures. Only active play counts. Adventures started before version 1.6 have incomplete times and aren’t ranked.
- Your snake keeps its skin for the whole adventure. Choose **New game** on your profile to start at level 1 with an unlocked skin. Your records and collection carry over.

## Run locally

Serve `web/` with a static server, for example `python3 -m http.server 8080 --directory web`, then open <http://localhost:8080/>. Use touch or a mouse, or steer with the arrow keys, sprint with left Shift and jump with Space.

Run `node tests/game.mjs` with Node.js 20 or later. To build locally, install JDK 17+, `zip`, Android SDK platform 35 and build-tools 35.0.0. Set `ANDROID_HOME` to the SDK directory and run `./build.sh`.

### Inspect game models

Open [tools/asset-sheets.html](tools/asset-sheets.html) directly in a browser to choose a model, save a PNG, or compare the bonus lineup and trucks. Each sheet shows eight views at 45° intervals, starting at the front, with a row per pose. Creature ranks have separate files. All PNGs go into one folder. Sort by name to see each bonus creature next to its drops, for example `bonus__08-israeli-snack-truck__creature.png` and `bonus__08-israeli-snack-truck__food__bamba.png`.

To capture everything with Chrome and Node.js 20+, run from the repository root:

```sh
npm install --prefix tools --no-package-lock --no-save playwright-core@1.66.1
export CHROME_BIN="$(command -v google-chrome || command -v chromium)"
node tools/asset-sheets.mjs
```

The default output is `screenshots/assets/`, outside the game. Supply an output directory and a path prefix to refresh just part of it, for example `node tools/asset-sheets.mjs screenshots/assets bonus/08` for the snack truck and drops, or `node tools/asset-sheets.mjs screenshots/assets overview` for the two comparison sheets.

### Regenerate the optional voice recordings

The game plays the small mono Opus clips in `web/voice/` on demand. The APK and browser builds warn if the local model or recordings are missing, but still use any available clips. A missing line plays silently with the question still on screen. **Normal builds never download or run a model.**

To change the narration, edit [the script](tools/voices.tsv) (clip ID, English, Hebrew). Install [uv](https://docs.astral.sh/uv/) and FFmpeg with `libopus`, then run from the repository root:

```sh
uv run tools/voices.py --download   # first run: fetch BlueV3 and render both languages
uv run --offline tools/voices.py    # regenerate later using the cached tools and model
```

The first command downloads about 206 MB of [BlueV3 weights and pronunciation data](https://huggingface.co/notmax123/BlueV3-onnx) to `.bluetts/model/` (ignored by Git, outside the game). Review and commit the resulting `.ogg` files, not the model. For new questions, match the clip ID in `web/game.js` to a row in the script. End each line with punctuation and add any new Hebrew words to the pronunciation table in `tools/voices.py`. This keeps Hebrew stress explicit without downloading a separate 1.2 GB model.

## Publish an update

GitHub Pages automatically publishes changes to `web/` on `main` after the game tests pass. The same workflow plays the game in Chrome and refreshes the screenshots above. To release a new Android build:

1. Increase `android:versionCode` and set `android:versionName` in `android/AndroidManifest.xml`. Push the tested commit to `main`.
2. Tag that commit with `v` followed by the version name, for example `git tag v1.3 && git push origin v1.3` for version `1.3`.
3. [GitHub Actions](https://github.com/LeavOA/sssnake/actions/workflows/android.yml) runs the game tests, checks the tag, signs and verifies the APK, then publishes it with `Sssnake.apk.sha256`. To check a download, run `sha256sum -c Sssnake.apk.sha256` alongside the APK.

Signing uses the Actions secrets `SSSNAKE_KEYSTORE_BASE64` (base64-encoded PKCS#12 keystore) and `SSSNAKE_STORE_PASSWORD`. Keep a secure backup of both outside the repository. Android updates require the same signing key.

## License

Sssnake’s original code and artwork are licensed under the [GNU General Public License, version 3 only](LICENSE) (`GPL-3.0-only`). The game is distributed without warranty. If you redistribute the APK, make the corresponding source available to recipients under GPLv3.

The bundled [Fredoka](web/art/Fredoka-LICENSE.txt) and [Rubik](web/art/Rubik-LICENSE.txt) fonts retain their SIL Open Font License 1.1 terms. The [Microsoft emoji](web/art/emoji-LICENSE.txt) retain their MIT license.

Narration was synthesized locally with [BlueTTS](https://github.com/maxmelichov/BlueTTS), using the [Shira voice](https://huggingface.co/notmax123/BlueV3-onnx/blob/main/LICENSES.md) derived from speaker 6548 of [LibriTTS-R](https://www.openslr.org/141/) (Koizumi et al., 2023, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The recordings are new performances of the game’s script, normalized and compressed. No model weights or reference recordings are shipped.
