# Sssnake · נחששש — handoff for the next agent

Start with [README.md](README.md) for controls, setup, audio generation and release instructions. The shipped baseline for this handoff is [v1.6](https://github.com/LeavOA/sssnake/releases/tag/v1.6). The browser and Android app share the game in `web/`. Keep it playable offline on older family tablets, in English and Hebrew, without an account.

## What made the game more fun

**Give the child something to notice, a choice to make and a chance to try a better idea.** A good test is whether they can say what they’ll do differently on their next pass.

- **The first field was busy but easy.** Steering barely mattered when food fell into the snake’s mouth. We spread encounters apart, enlarged the zones, then added encounters back when travel became empty. Tune spacing, camera coverage and encounter count separately. Leave room for a long snake to turn. Compare hands-off growth with deliberate hunting from the same start; check for long stretches with nothing worth steering toward, too.
- **The Pace Bird was the breakthrough.** It matches your speed, so even sprinting straight at it won’t close the gap. Staying with it makes it visibly tire. That gave us a pattern for 13 prey and 10 foe families: teach one recognizable behavior, vary it across zones, then introduce a twist. A firefly’s route becomes a figure eight, a mouse needs coaxing out of successive holes, a squirrel doubles back over the snake. Reward the harder catch. Don’t just raise speed or health.
- **Danger should invite a decision.** Put treasure on pulsing spikes and a fast bunny beyond a speed pad. Show where and when a foe will strike, respect the warning once committed, and leave a real escape route even beside walls. Only one foe attacks at a time. A larger hunter can become tomorrow’s meal. Damage and tail cuts scatter only part of the loss as recoverable gold. Avoid unavoidable pursuit and powers that erase the food you’re trying to catch; laser eyes were deliberately removed.
- **The world should feel continuous.** Keep one arena with a permanent outer wall. After each boss, change the scenery and encounters around the snake without a teleport or camera reset. The last boss leads to a celebration, records and optional free roam, not another transition.
- **Math belongs in the chase.** The number above a creature is the threshold; equality is safe. The gold `+` is the reward. The newest 2× or 3× replaces the previous one in either order, applies to one bite and shows and speaks the full equation. Keep the head, destination and warnings readable. Bosses ask three questions per milestone; praise correct answers without talking over the next question. A child playing muted must get the same clues.

## How to iterate

1. **Play before proposing more content.** Try the opening, a middle zone and Dragon Peak. Describe the dull or unfair moment in player terms. For a broad change, use a fresh playtester or subagent to challenge the design. Separate mechanics, art and menu critiques helped; have the reviewers play the integrated result and act on their findings.
2. **Prototype a single encounter.** Write down its cue, the player’s move, the payoff and the recovery window. Try chasing directly, intercepting, missing and returning. Can a child discover the trick without the guide? Does the trick still work at high speed and large body size? Only then extend the family across ranks.
3. **Ship the whole behavior.** Match the model, animation, collision, hint, reward, guide and both languages. Use projected solids with real volume, not flat sprites on a tilted board. Size rivals by level. Give skins distinct faces and silhouettes; locked skins stay silhouettes. Unlocking a skin never changes the current run. Choose it when starting a new game.
4. **Verify the experience, not just the simulation.** Run `node tests/game.mjs` (includes `tests/foes.mjs`). Add deterministic cases for the decision or escape route that could regress. Then actually steer in a browser. Check phone portrait and tablet landscape, RTL and LTR, both button sides, muted audio, pause/resume and an older save. Test Android-specific work in a WebView; a desktop screenshot won’t catch an empty canvas on old Android.

## Where changes belong

| Area | Start here |
| --- | --- |
| World, progression, saves | `web/game.js`: `Adventure`, `wildlife`, `rankOf`, `habitats`, `newPlayer`, `freshRun`, `finishRun`. `web/ui.js` owns persistence and the active-play clock. |
| Encounter behavior and cues | `web/prey.js`, `web/foes.js`; models in `web/prey-art.js` and `web/foe-art.js`. Keep telegraphs tied to simulation state even with reduced motion. |
| Drawing | `web/view.js`, `web/terrain.js`, `web/models.js`, `web/solids.js` and `web/paint.js`. Preserve WebGL and the projected software renderer. Cull off-screen cells; avoid per-frame allocations. |
| Controls, menus and language | `web/index.html` sets classic script order. `web/ui.js` includes the guide and HUD; `web/words.js` holds Hebrew text. Keep equations LTR within RTL and isolate player names. `web/finale.js` and `web/finale.css` handle results. |
| Sound | `web/score.js` builds intensity across ten fights and ducks under speech. Device TTS was unreliable, especially Hebrew on Linux/Firefox. Use the optional local BlueTTS recordings in `web/voice/`; never ship `.bluetts/`. |
| Distribution | `build.sh` packages the same web assets. `android/MainActivity.java` hosts them. `android/Release.java`, `android/Updates.java` and `android/UpdateProvider.java` handle user-initiated, verified updates and installer consent. |

## Preserve player trust

- Keep the `sssnake:1` save compatible. No default players. Preserve profiles, lifetime records and unlocked skins across new runs. Keep active time and catch counts per run, freeze them at victory, and exclude incomplete legacy times from the local top 20. Never clear real saves to test a migration.
- Keep the app lightweight. No network for gameplay, narration or scores. An Android update check is an explicit Settings action. Never bypass checksum, package, signer, version or Android permission checks.
- For releases, follow the README. Eligible `main` pushes deploy Pages and generate the README images via `.github/screenshots.mjs`; a matching version tag publishes the signed APK. Don’t hand-edit generated screenshots, change the signing identity or commit keys. Verify the published download, not just the local build.
