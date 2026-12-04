// main.js — Stellar Drift: the game loop and the rules. Fly the ship, scan the
// eight sites, mind fuel and hull, dodge asteroids and solar flares, refuel at
// stations, and chart the whole map. One fixed 60fps step; the ?shot= scenes
// stage a frame through the same step function the live game uses.

import { WORLD_W, WORLD_H, SUN, SITES, STATIONS, SCAN_RANGE, SURVEY_GOAL, createAsteroids, createStars, dist, nearestSite } from './world.js';
import { createShip, stepShip, collideCircle, FUEL_MAX, HULL_MAX } from './ship.js';
import { createKeys, initKeyboard, readLiveInput, initMouse, emptyInput } from './input.js';
import { initAudio, playSound, toggleMute } from './audio.js';
import { drawGame, CANVAS_W, CANVAS_H, cameraFor } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const SCAN_TIME = 1.4;
const FLARE_PERIOD = 48;
const FLARE_WARN = 6;
const FLARE_LEN = 9;
const REFUEL_RATE = 30;
const REFUEL_PRICE = 1; // credits per 10 fuel
const DOCK_RANGE = 220;

/** A fresh survey: ship, map, empty log, full tanks, no discoveries yet. */
export function createGame() {
  for (const s of SITES) s.surveyed = false;
  return {
    ship: createShip(),
    asteroids: createAsteroids(),
    stars: createStars(),
    log: ['Survey launched from Helios Station. 8 sites to chart.'],
    credits: 40,
    cargo: 0,
    time: 0,
    screen: 'title', // title | play | complete | wrecked
    scanTarget: null,
    scanProgress: 0,
    navMarker: null,
    nearestSite: null,
    flare: { timer: FLARE_PERIOD, warn: false, warnIn: 0, active: false, activeIn: 0 },
    particles: [],
    dockedStation: null,
    refuelNote: 0,
    t: 0,
  };
}

function addLog(game, line) {
  game.log.push(line);
  if (game.log.length > 40) game.log.shift();
}

function addParticles(game, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 20 + Math.random() * 60;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.4, maxLife: 0.9, r: 1.5 + Math.random() * 2, color });
  }
}

/** Start a scan of `site` (called by E or by clicking the planet). */
export function tryScan(game, site) {
  if (game.screen !== 'play' || !site) return false;
  if (site.surveyed) {
    addLog(game, `${site.name} already charted — nothing new to find.`);
    return false;
  }
  const d = dist(game.ship.x, game.ship.y, site.x, site.y) - site.r;
  if (d > SCAN_RANGE) {
    addLog(game, `${site.name} out of scan range — fly closer (${Math.round(d)} > ${SCAN_RANGE}).`);
    playSound('alarm');
    return false;
  }
  game.scanTarget = site;
  game.scanProgress = 0.01;
  playSound('scan');
  return true;
}

/** Finish a scan: the discovery lands, credits and cargo are banked. */
function finishScan(game) {
  const site = game.scanTarget;
  game.scanTarget = null;
  game.scanProgress = 0;
  if (!site || site.surveyed) return;
  site.surveyed = true;
  game.credits += site.value;
  game.cargo += 10 + Math.round(site.value / 12);
  addLog(game, site.log);
  addParticles(game, site.x, site.y, '#8dff9a', 26);
  playSound('discover');
  const done = SITES.filter((s) => s.surveyed).length;
  if (done >= SURVEY_GOAL) {
    game.screen = 'complete';
    playSound('win');
    addLog(game, `SURVEY COMPLETE — all ${SURVEY_GOAL} sites charted!`);
  }
}

/** One fixed step of the live rules. `input` is the ship input for this tick. */
export function stepGame(game, input) {
  game.t += STEP;
  if (game.screen === 'title' || game.screen === 'wrecked') return;
  if (game.screen === 'complete') {
    // Free roam after the win: the ship still flies, the log still records.
    stepShip(game.ship, input, STEP);
    return;
  }
  game.time += STEP;
  const ship = game.ship;

  // Solar flare clock: warn, then burn anything too close to Sol Prime.
  const fl = game.flare;
  fl.timer -= STEP;
  if (fl.timer <= 0 && !fl.warn && !fl.active) {
    fl.warn = true;
    fl.warnIn = FLARE_WARN;
    playSound('alarm');
    addLog(game, 'WARNING: solar flare inbound — clear of Sol Prime!');
  }
  if (fl.warn) {
    fl.warnIn -= STEP;
    if (fl.warnIn <= 0) {
      fl.warn = false;
      fl.active = true;
      fl.activeIn = FLARE_LEN;
    }
  } else if (fl.active) {
    fl.activeIn -= STEP;
    if (dist(ship.x, ship.y, SUN.x, SUN.y) < SUN.danger) {
      ship.hull -= 9 * STEP;
      if (Math.random() < 0.1) addParticles(ship.x, ship.y, '#ff7a1a', 2);
    }
    if (fl.activeIn <= 0) {
      fl.active = false;
      fl.timer = FLARE_PERIOD;
      addLog(game, 'Solar flare passed. The map is quiet again.');
    }
  }

  stepShip(ship, input, STEP);
  if (ship.thrusting && Math.random() < 0.3) playSound('thrust');

  // Collisions: sun, planets, asteroids. Hard hits cost hull.
  const hitSun = collideCircle(ship, SUN.x, SUN.y, SUN.r);
  if (hitSun > 120) {
    ship.hull -= 10;
    addParticles(ship.x, ship.y, '#ff7a1a', 14);
    playSound('hit');
    addLog(game, 'Hull scraped on Sol Prime — that star bites.');
  }
  for (const s of SITES) {
    const v = collideCircle(ship, s.x, s.y, s.r);
    if (v > 140) {
      ship.hull -= 8;
      addParticles(ship.x, ship.y, s.color, 12);
      playSound('hit');
      addLog(game, `Clipped ${s.name} — hull down to ${Math.max(0, Math.round(ship.hull))}%.`);
    }
  }
  for (const rock of game.asteroids) {
    const v = collideCircle(ship, rock.x, rock.y, rock.r);
    if (v > 110) {
      ship.hull -= 12;
      addParticles(ship.x, ship.y, '#c8ccd8', 16);
      playSound('hit');
      addLog(game, `Asteroid strike! Hull ${Math.max(0, Math.round(ship.hull))}%.`);
      break;
    }
  }

  // Stations: drift close and the tanks refill (for credits); empty tanks get
  // an emergency tow to the pad so a run can never soft-lock.
  game.dockedStation = null;
  for (const st of STATIONS) {
    const d = dist(ship.x, ship.y, st.x, st.y);
    if (d < DOCK_RANGE) {
      game.dockedStation = st;
      if (ship.fuel < FUEL_MAX) {
        const want = Math.min(REFUEL_RATE * STEP, FUEL_MAX - ship.fuel);
        const cost = (want / 10) * REFUEL_PRICE;
        if (game.credits >= cost) {
          game.credits -= cost;
          ship.fuel += want;
        } else {
          ship.fuel += want * 0.4; // emergency ration: slow, but never stranded
        }
        game.refuelNote = game.t;
        if (Math.random() < 0.05) playSound('dock');
      }
      if (ship.fuel <= 0) {
        // Tug: pull a dead ship gently onto the pad.
        ship.vx += (st.x - ship.x) * 0.4 * STEP;
        ship.vy += (st.y - ship.y) * 0.4 * STEP;
      }
    }
  }

  // Scan in progress: hold the beam on the target until it completes.
  if (game.scanTarget) {
    const d = dist(ship.x, ship.y, game.scanTarget.x, game.scanTarget.y) - game.scanTarget.r;
    if (d > SCAN_RANGE + 60) {
      addLog(game, `Scan of ${game.scanTarget.name} lost — flew out of range.`);
      game.scanTarget = null;
      game.scanProgress = 0;
    } else {
      game.scanProgress += STEP / SCAN_TIME;
      if (game.scanProgress >= 1) finishScan(game);
    }
  }

  // Nearest site, for the hint line and the E key.
  game.nearestSite = nearestSite(ship.x, ship.y, SCAN_RANGE + 120, SITES);

  // Particles drift and fade.
  for (const p of game.particles) {
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.life -= STEP;
  }
  game.particles = game.particles.filter((p) => p.life > 0);

  if (ship.hull <= 0) {
    ship.hull = 0;
    game.screen = 'wrecked';
    addLog(game, 'SHIP LOST — hull integrity zero.');
    playSound('alarm');
  }
}

// ---- boot: canvas, loop, input, screenshot staging -------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const game = createGame();
const keys = createKeys();
initKeyboard(keys);

function resize() {
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H);
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  canvas.style.width = `${Math.floor(CANVAS_W * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

/** Convert a canvas-pixel click to world coordinates, then scan or mark. */
initMouse(canvas, (px, py) => {
  initAudio();
  if (game.screen !== 'play' && game.screen !== 'complete') return;
  const rect = canvas.getBoundingClientRect();
  const sx = px / rect.width;
  const sy = py / rect.height;
  const cam = cameraFor(game.ship);
  const wx = cam.x + sx * CANVAS_W;
  const wy = cam.y + sy * CANVAS_H;
  const site = nearestSite(wx, wy, 320, SITES);
  if (site) {
    if (!tryScan(game, site)) {
      // Clicked a planet too far away: mark it as the nav target instead.
      game.navMarker = { x: site.x, y: site.y };
    } else {
      game.navMarker = null;
    }
  } else {
    game.navMarker = { x: wx, y: wy };
  }
});

let acc = 0;
let last = performance.now();
let statusTimer = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const { input, edges } = readLiveInput(keys);
  if (edges.confirm && game.screen === 'title') {
    initAudio();
    game.screen = 'play';
    addLog(game, 'Launch confirmed. Chart all 8 sites.');
    playSound('scan');
  }
  if (edges.restart && (game.screen === 'wrecked' || game.screen === 'complete')) {
    const fresh = createGame();
    Object.assign(game, fresh);
    game.screen = 'play';
  }
  if (edges.scan && game.screen === 'play') {
    initAudio();
    tryScan(game, game.nearestSite);
  }
  if (edges.confirm && game.screen === 'complete') game.screen = 'play';
  if (game.screen === 'play' || game.screen === 'complete') {
    acc += dt;
    while (acc >= STEP) {
      stepGame(game, input);
      acc -= STEP;
    }
  }
  drawGame(ctx, game, game.t);
  statusTimer += dt;
  if (statusTimer > 1) {
    statusTimer = 0;
    const surveyed = SITES.filter((s) => s.surveyed).length;
    status.textContent = `Fuel ${Math.round(game.ship.fuel)}, hull ${Math.round(game.ship.hull)}, ${game.credits} credits, ${surveyed} of ${SURVEY_GOAL} sites charted.`;
  }
  requestAnimationFrame(frame);
}

// M toggles sound (a plain key listener, outside the game keys).
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    const muted = toggleMute();
    addLog(game, muted ? 'Sound off.' : 'Sound on.');
  }
});

// Screenshot staging: ?shot=cover|scan|station|complete renders one deterministic
// frame of the real game and flags it ready for the capture script.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  stageShot(game, shotName);
  drawGame(ctx, game, game.t);
  window.__SHOT_READY__ = true;
  window.__GAME_DEBUG__ = () => ({
    screen: game.screen,
    fuel: Math.round(game.ship.fuel),
    hull: Math.round(game.ship.hull),
    credits: Math.round(game.credits),
    cargo: game.cargo,
    surveyed: SITES.filter((s) => s.surveyed).length,
    log: game.log.slice(-3),
  });
} else {
  window.__GAME_DEBUG__ = () => ({
    screen: game.screen,
    fuel: Math.round(game.ship.fuel),
    hull: Math.round(game.ship.hull),
    credits: Math.round(game.credits),
    cargo: game.cargo,
    surveyed: SITES.filter((s) => s.surveyed).length,
    log: game.log.slice(-3),
  });
  requestAnimationFrame(frame);
}
