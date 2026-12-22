# dim-sum-dash-kart

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/sina22331/dim-sum-dash-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/sina22331/dim-sum-dash-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**DIM SUM DASH** — a Hong Kong tea-house kart racer. Twelve dim sum racers in bamboo-steamer karts drift, boost and steam each other across 4 tracks: **4 tracks, 12 racers, 8 items, 24 collectible dim sum, 3-lap cups.** Pseudo-3D canvas racing with a full HUD (lap counter, live standings, minimap, item roulette), Grand Cup points across all four tracks, Single Race, Time Trial and Endless Rush modes, three difficulties, drift-boost tiers (blue/orange/purple sparks), slipstream boosts, position-weighted item comebacks and procedural WebAudio sound. Everything is drawn and synthesised in code — no image, font or audio files, zero network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Any static file server pointed at `game/` works too. Controls: arrows/WASD to drive, Shift/Space + steer to drift (release for boost), E/Enter to use an item, P pause, M mute. Mouse and touch work on menus.

## What's inside

- **4 tracks** — Harbor Breakfast (sunrise), Bamboo Market (tight corners), Tea Terrace (golden hour), Neon Night Market (midnight neon), each with its own palette, scenery and corner rhythm
- **12 racers** — Har Gow Harry, Siu Mai Sue, Bao Bun Ben and friends, all selectable with speed/accel/handling stats
- **8 items** — Chili Oil Boost, Soy Slick, Tea Shield, Ginger Snap, Sesame Star, Chopstick Dart, Steam Cloud, Lucky Coin
- **24 dim sum** pickups to collect for top speed, tracked by type
- **4 modes** — Grand Cup (4 tracks, points table), Single Race, Time Trial (best lap), Endless Rush
- Source split by job under `game/src/`: `data.js` catalogues, `track.js` segment tracks, `race.js` simulation, `render.js` pseudo-3D renderer + HUD, `art.js` procedural art, `screens.js` menus/results, `audio.js` synth sound, `main.js` boot/input

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
