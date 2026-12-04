# stellar-drift-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/rapid-falcon-16-9117/stellar-drift-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/rapid-falcon-16-9117/stellar-drift-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot a survey ship across a procedurally generated star map and chart all **8 named sites** — Aurelia (Helium-3), Vesta Prime (Iron Ore), Thalassa (Water Ice), Pyrrhos (Sulfur Crystals), Kepler's Garden (Xenospores), The Maw (Exotic Matter), Nyx (Void Crystals) and Solace (Ancient Ruins) — each with its own resource, credit value and discovery log entry. **2 refuelling stations** (Helios, Bastion), **3 asteroid fields** (48 rocks), **1 sun** with timed solar flares, a live **discovery log**, a star-map minimap, and a **fuel / hull / credits / cargo** economy: thrust burns fuel, scans pay credits, docking refuels. Chart all 8 sites to complete the survey.

- **Controls:** W / ↑ thrust · A D steer · S brake · E or mouse click scans a nearby planet · click empty space drops a nav marker · M toggles sound · R restarts.
- **Goal:** survey 8/8 sites. Hull 0% ends the run; empty tanks get an emergency tow at a station, so a survey can never soft-lock.
- **Tech:** vanilla JS + canvas, 7 source files, no libraries, no network requests, WebAudio bleeps synthesised in code. All art is drawn in code.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.

## Screenshots

1. `1-cover.png` — mid-flight near Aurelia, 3 sites charted, HUD + discovery log.
2. `2-scan.png` — scanning Thalassa, beam at 56%.
3. `3-station.png` — refuelling at Helios Station.
4. `4-complete.png` — all 8 sites charted, survey complete.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9fhtyn8n&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
