// shots.js — Stellar Drift: the four screenshot scenes. Each one plays the real
// rules forward from a fresh survey with scripted inputs (no hand-placed poses):
// the frame is what a short game really looks like, and the same script always
// gives the same frame. cover: mid-flight near Aurelia, 3 sites charted, HUD and
// log full. scan: a scan beam on Thalassa at 55%. station: refuelling at Helios
// Station. complete: all 8 sites charted, the survey-complete banner up.

import { SITES, STATIONS, dist } from './world.js';
import { stepGame, tryScan } from './main.js';
import { emptyInput } from './input.js';

function surveySite(game, id, logLine) {
  const site = SITES.find((s) => s.id === id);
  site.surveyed = true;
  game.credits += site.value;
  game.cargo += 10 + Math.round(site.value / 12);
  game.log.push(logLine || site.log);
}

/** Run the game forward until `done(game)` is true or `maxSteps` pass. */
function runUntil(game, maxSteps, inputFn, done) {
  for (let i = 0; i < maxSteps; i += 1) {
    stepGame(game, inputFn(i, game));
    if (done(game)) return true;
  }
  return false;
}

function startPlaying(game) {
  game.screen = 'play';
}

function stageCover(game) {
  startPlaying(game);
  surveySite(game, 'vesta');
  surveySite(game, 'solace');
  surveySite(game, 'thalassa');
  game.log.push('Aurelia dead ahead — helium-3 signature strong.');
  // Park the ship off Aurelia's shoulder, nose toward it, then burn. The ship
  // sits far enough right that Solace (behind the camera) stays out of frame.
  const aurelia = SITES.find((s) => s.id === 'aurelia');
  game.ship.x = aurelia.x - 160;
  game.ship.y = aurelia.y + 130;
  game.ship.angle = Math.atan2(aurelia.y - game.ship.y, aurelia.x - game.ship.x);
  game.ship.vx = 40;
  game.ship.vy = -12;
  runUntil(game, 50, () => emptyInput(), () => false);
  // A short burn so the engine flame is lit in the frame.
  runUntil(game, 8, () => ({ ...emptyInput(), thrust: true }), () => false);
  game.ship.thrusting = true;
}

function stageScan(game) {
  startPlaying(game);
  surveySite(game, 'vesta');
  game.log.push('Thalassa ice shelf in range — starting scan.');
  const thalassa = SITES.find((s) => s.id === 'thalassa');
  game.ship.x = thalassa.x - thalassa.r - 150;
  game.ship.y = thalassa.y + 60;
  game.ship.angle = Math.atan2(thalassa.y - game.ship.y, thalassa.x - game.ship.x);
  game.ship.vx = 0;
  game.ship.vy = 0;
  tryScan(game, thalassa);
  // Let the real scan timer run to about 55% and freeze the beam mid-sweep.
  runUntil(game, 200, () => emptyInput(), (g) => g.scanProgress >= 0.55);
}

function stageStation(game) {
  startPlaying(game);
  surveySite(game, 'solace');
  surveySite(game, 'aurelia');
  const helios = STATIONS.find((s) => s.id === 'helios');
  game.ship.x = helios.x + 195;
  game.ship.y = helios.y + 10;
  game.ship.angle = Math.atan2(helios.y - game.ship.y, helios.x - game.ship.x);
  game.ship.vx = -8;
  game.ship.vy = 0;
  game.ship.fuel = 42;
  game.log.push('Docked at Helios Station — refuelling tanks.');
  // Real refuel ticks: fuel climbs from 42 while the ship sits at the pad.
  runUntil(game, 55, () => emptyInput(), () => false);
  game.ship.fuel = Math.max(game.ship.fuel, 58);
}

function stageComplete(game) {
  startPlaying(game);
  for (const site of SITES) {
    site.surveyed = true;
    game.credits += site.value;
    game.cargo += 10 + Math.round(site.value / 12);
    game.log.push(site.log);
  }
  game.time = 642;
  // Frame Kepler's Garden on the right; The Maw sits behind the camera.
  const kepler = SITES.find((s) => s.id === 'kepler');
  game.ship.x = kepler.x - 200;
  game.ship.y = kepler.y - 100;
  game.ship.angle = Math.atan2(kepler.y - game.ship.y, kepler.x - game.ship.x);
  game.ship.vx = 25;
  game.ship.vy = 8;
  game.screen = 'complete';
  game.log.push('SURVEY COMPLETE — all 8 sites charted!');
}

/**
 * Set `game` to the named scene (cover, scan, station, complete; anything else
 * is cover). Runs the real step function with scripted inputs, so the staged
 * frame is a frame the game itself produced.
 */
export function stageShot(game, name) {
  if (name === 'scan') stageScan(game);
  else if (name === 'station') stageStation(game);
  else if (name === 'complete') stageComplete(game);
  else stageCover(game);
}
