[![Stellar Drift](https://img.shields.io/badge/Stellar%20Drift-space%20exploration%20game-blue)](https://github.com/rapid-falcon-16-9117/stellar-drift-game)

# Stellar Drift — Survey the Star Map

Pilot a survey ship across a procedurally generated star map and chart all **8 named
sites** — Aurelia (Helium-3), Vesta Prime (Iron Ore), Thalassa (Water Ice), Pyrrhos
(Sulfur Crystals), Kepler's Garden (Xenospores), The Maw (Exotic Matter), Nyx (Void
Crystals) and Solace (Ancient Ruins) — each with its own resource, credit value and
discovery log entry. **2 refuelling stations** (Helios, Bastion), **3 asteroid fields**
(48 rocks), **1 sun** with timed solar flares, a live **discovery log**, a star-map
minimap, and a **fuel / hull / credits / cargo** economy: thrust burns fuel, scans pay
credits, docking refuels. Chart all 8 sites to complete the survey.

- **Controls:** W / ↑ thrust · A D steer · S brake · E or mouse click scans a nearby
  planet · click empty space drops a nav marker · M toggles sound · R restarts.
- **Goal:** survey 8/8 sites. Hull 0% ends the run; empty tanks get an emergency tow
  at a station, so a survey can never soft-lock.
- **Tech:** vanilla JS + canvas, 7 source files, no libraries, no network requests,
  WebAudio bleeps synthesised in code. All art is drawn in code.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.

## Screenshots

1. `1-cover.jpg` — mid-flight near Aurelia, 3 sites charted, HUD + discovery log.
2. `2-scan.jpg` — scanning Thalassa, beam at 55%.
3. `3-station.jpg` — refuelling at Helios Station.
4. `4-complete.jpg` — all 8 sites charted, survey complete.

Referral code: `9fhtyn8n`
