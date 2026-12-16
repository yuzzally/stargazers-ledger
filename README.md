# The Stargazer's Ledger

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/yuzzally/stargazers-ledger/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/yuzzally/stargazers-ledger/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

A spot-the-difference game about Keeper Wren, who files the night sky
into painted plates and keeps mis-copying them. Six plates (Observatory
Hill, Alpine Village Dawn, Desert Caravan Dusk, Mushroom Hollow, Balloon
Skyport, Crater Observatory), nine differences each, 54 in the ledger.

Both panels are painted from one prop list per plate; the copied plate
hides, recolours, moves, grows, flips or adds props, so every difference
is fair by construction and named in the found list. Gold markers with
green ticks land on both pictures, a big counter shows how many remain,
and the hunt runs against the lamp: combo scoring, three hints per
plate, a magnifier, a mirrored keyboard crosshair, stars and unlocks.

## Play

Open `game/index.html` in a desktop browser. No build step, no network.
Click either plate, or move the crosshair with arrows/WASD and press
Enter. Hold Shift (or press M) for the magnifier, H for a hint, 1-6 to
switch plates, R to restart, N to mute.

## Layout

- `game/src/plates.js` - the six plates and their 54 differences
- `game/src/paint.js` - backdrops and every prop painter
- `game/src/engine.js` - rules, scoring and the whole frame
- `game/src/audio.js` - WebAudio chimes, no audio files
- `game/src/main.js` - boot, input, screenshot staging
- `main.ts` - hands the game in and writes the dossier

Built for the make.fun bounty
[best-spot-the-difference-game-20261216-0400](https://make.fun/c/best-spot-the-difference-game-20261216-0400).
Join make.fun with referral code `fsk7668w`.
