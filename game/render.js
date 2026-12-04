// render.js — Stellar Drift: every pixel is drawn in code. Starfield, sun, planets
// with rings and craters, the survey ship, scan beams, the HUD (fuel, hull,
// credits, cargo, sites surveyed), the discovery log, the minimap, and the
// title / wrecked / survey-complete screens.

import { WORLD_W, WORLD_H, SUN, SITES, STATIONS, SURVEY_GOAL } from './world.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

const FONT = "'Segoe UI', system-ui, sans-serif";

/** Camera: centred on the ship, clamped to the map. */
export function cameraFor(ship) {
  return {
    x: Math.max(0, Math.min(WORLD_W - CANVAS_W, ship.x - CANVAS_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - CANVAS_H, ship.y - CANVAS_H / 2)),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx, cam, stars, t) {
  for (let layer = 0; layer < 3; layer += 1) {
    const par = [0.25, 0.5, 0.8][layer];
    for (const s of stars[layer]) {
      const sx = ((s.x - cam.x * par) % WORLD_W + WORLD_W) % WORLD_W;
      const sy = ((s.y - cam.y * par) % WORLD_H + WORLD_H) % WORLD_H;
      const vx = sx - cam.x * (1 - par);
      const vy = sy - cam.y * (1 - par);
      if (vx < -4 || vx > CANVAS_W + 4 || vy < -4 || vy > CANVAS_H + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * 1.5 + s.tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(vx, vy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, cam, t, flare) {
  const x = SUN.x - cam.x;
  const y = SUN.y - cam.y;
  if (x < -260 || x > CANVAS_W + 260 || y < -260 || y > CANVAS_H + 260) return;
  const pulse = flare.active ? 1.5 + 0.3 * Math.sin(t * 12) : 1 + 0.05 * Math.sin(t * 2);
  const glow = ctx.createRadialGradient(x, y, SUN.r * 0.4, x, y, SUN.r * 2.6 * pulse);
  glow.addColorStop(0, flare.active ? 'rgba(255,90,40,0.85)' : 'rgba(255,200,90,0.8)');
  glow.addColorStop(0.4, 'rgba(255,150,50,0.25)');
  glow.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - SUN.r * 3, y - SUN.r * 3, SUN.r * 6, SUN.r * 6);
  const body = ctx.createRadialGradient(x - 20, y - 20, 10, x, y, SUN.r);
  body.addColorStop(0, '#fff6c8');
  body.addColorStop(0.6, '#ffb347');
  body.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, SUN.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff2c0';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('SOL PRIME — keep clear during flares', x, y + SUN.r + 24);
}

function drawPlanet(ctx, cam, site, t) {
  const x = site.x - cam.x;
  const y = site.y - cam.y;
  if (x < -220 || x > CANVAS_W + 220 || y < -220 || y > CANVAS_H + 220) return;
  if (site.ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.4);
    ctx.strokeStyle = 'rgba(220,220,240,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.r * 1.7, site.r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(x - site.r * 0.35, y - site.r * 0.35, site.r * 0.15, x, y, site.r);
  g.addColorStop(0, lighten(site.color, 70));
  g.addColorStop(0.55, site.color);
  g.addColorStop(1, darken(site.color, 55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, site.r, 0, Math.PI * 2);
  ctx.fill();
  // Craters / surface marks, fixed by site id so they never wander.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const seed = site.id.charCodeAt(0) + site.id.length * 7;
  for (let i = 0; i < 5; i += 1) {
    const a = (seed + i * 1.7) % (Math.PI * 2);
    const d = site.r * (0.25 + ((seed + i * 3) % 10) / 16);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, site.r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  if (site.id === 'maw') {
    ctx.strokeStyle = 'rgba(220,180,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, site.r * 0.55 + 3 * Math.sin(t * 3), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name + resource label under the planet (only when it fits on screen).
  if (x > 90 && x < CANVAS_W - 90) {
    ctx.textAlign = 'center';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(site.name.toUpperCase(), x, y + site.r + 22);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = site.surveyed ? '#8dff9a' : '#ffd75e';
    ctx.fillText(site.surveyed ? `✓ ${site.resource} — charted` : `${site.resource} — unscanned`, x, y + site.r + 40);
  }
}

function drawStation(ctx, cam, st, t) {
  const x = st.x - cam.x;
  const y = st.y - cam.y;
  if (x < -120 || x > CANVAS_W + 120 || y < -120 || y > CANVAS_H + 120) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 0.5) * 0.05);
  ctx.fillStyle = '#3a4152';
  ctx.fillRect(-34, -10, 68, 20);
  ctx.fillStyle = st.color;
  ctx.fillRect(-46, -4, 14, 8);
  ctx.fillRect(32, -4, 14, 8);
  ctx.fillStyle = '#8fd8ff';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (x > 110 && x < CANVAS_W - 110) {
    ctx.textAlign = 'center';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = '#ffd75e';
    ctx.fillText(st.name.toUpperCase(), x, y + 58);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText('REFUEL — dock within 220', x, y + 75);
  }
}

function drawAsteroids(ctx, cam, rocks) {
  ctx.fillStyle = '#8a8f9e';
  for (const r of rocks) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -40 || x > CANVAS_W + 40 || y < -40 || y > CANVAS_H + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r.rot);
    ctx.fillStyle = `rgb(${r.shade},${r.shade + 4},${r.shade + 12})`;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const rr = r.r * (0.8 + 0.2 * Math.sin(i * 2.3 + r.rot));
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, cam, ship, t) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(t * 40) * 5;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    flame.addColorStop(0, '#fff3a0');
    flame.addColorStop(0.5, '#ff9a2a');
    flame.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4fa8e8';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Soft engine glow so the ship reads at a glance.
  ctx.fillStyle = 'rgba(120,180,255,0.18)';
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
}

function drawScanBeam(ctx, cam, game, t) {
  if (!game.scanTarget || game.scanProgress <= 0) return;
  const x = game.scanTarget.x - cam.x;
  const y = game.scanTarget.y - cam.y;
  const p = game.scanProgress;
  ctx.strokeStyle = `rgba(120,255,170,${0.9 - p * 0.4})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, game.scanTarget.r + 8 + p * 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,255,170,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(game.ship.x - cam.x, game.ship.y - cam.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = '#8dff9a';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${game.scanTarget.name.toUpperCase()}… ${Math.round(p * 100)}%`, x, y - game.scanTarget.r - 16);
}

function drawParticles(ctx, cam, particles) {
  for (const p of particles) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNavMarker(ctx, cam, marker, t) {
  if (!marker) return;
  const x = marker.x - cam.x;
  const y = marker.y - cam.y;
  const pulse = 6 + 2 * Math.sin(t * 4);
  ctx.strokeStyle = 'rgba(255,215,94,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 10 + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd75e';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('NAV', x, y - 18);
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 0) {
    roundRect(ctx, x + 2, y + 2, inner, h - 4, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 4);
}

function drawHUD(ctx, game) {
  const { ship } = game;
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, 52);
  ctx.fillStyle = '#ffd75e';
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('STELLAR DRIFT', 14, 33);
  bar(ctx, 200, 14, 190, 24, ship.fuel / 100, ship.fuel < 25 ? '#ff5a4a' : '#4fa8e8', 'FUEL', `${Math.round(ship.fuel)}`);
  bar(ctx, 404, 14, 170, 24, ship.hull / 100, ship.hull < 30 ? '#ff5a4a' : '#5ec96e', 'HULL', `${Math.round(ship.hull)}`);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`◈ ${Math.round(game.credits)} cr`, 596, 32);
  ctx.fillText(`▣ CARGO ${game.cargo} t`, 716, 32);
  const surveyed = SITES.filter((s) => s.surveyed).length;
  ctx.fillStyle = surveyed === SURVEY_GOAL ? '#8dff9a' : '#ffd75e';
  ctx.fillText(`SITES ${surveyed}/${SURVEY_GOAL}`, 876, 32);
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText(`⏱ ${fmtTime(game.time)}`, 1006, 32);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('M sound', 1150, 32);
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawLog(ctx, game) {
  const x = 14;
  const y = 64;
  const w = 380;
  const entries = game.log.slice(-6);
  const h = 34 + entries.length * 19;
  ctx.fillStyle = 'rgba(4,8,20,0.66)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,220,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd75e';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('— DISCOVERY LOG —', x + 12, y + 21);
  ctx.font = `13px ${FONT}`;
  entries.forEach((line, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#ffffff' : '#b9c8e2';
    ctx.fillText(line.length > 52 ? line.slice(0, 52) + '…' : line, x + 12, y + 42 + i * 19);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('No discoveries yet. Fly to a planet and scan it.', x + 12, y + 42);
  }
}

function drawMinimap(ctx, game) {
  const w = 210;
  const h = 160;
  const x = CANVAS_W - w - 14;
  const y = CANVAS_H - h - 14;
  ctx.fillStyle = 'rgba(4,8,20,0.66)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,220,0.35)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(x + SUN.x * sx, y + SUN.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const s of SITES) {
    ctx.fillStyle = s.surveyed ? '#8dff9a' : s.color;
    ctx.beginPath();
    ctx.arc(x + s.x * sx, y + s.y * sy, s.surveyed ? 4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const st of STATIONS) {
    ctx.fillStyle = '#ffd75e';
    ctx.fillRect(x + st.x * sx - 3, y + st.y * sy - 3, 6, 6);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + game.ship.x * sx, y + game.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + game.ship.x * sx, y + game.ship.y * sy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9fb4d8';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('STAR MAP', x + 8, y + 15);
}

function drawHints(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,20,0.6)';
  ctx.fillRect(0, CANVAS_H - 30, CANVAS_W, 30);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  const nearest = game.nearestSite;
  const tip = nearest
    ? (nearest.surveyed ? `Near ${nearest.name} — already charted.` : `Near ${nearest.name} — press E or click it to SCAN (${nearest.resource}).`)
    : 'W thrust · A/D steer · S brake · E or click: scan a nearby planet · dock at a station to refuel';
  ctx.fillText(tip, CANVAS_W / 2, CANVAS_H - 11);
}

function drawFlareBanner(ctx, game) {
  if (!game.flare.warn && !game.flare.active) return;
  const text = game.flare.active
    ? '⚠ SOLAR FLARE — hull taking damage near Sol Prime!'
    : `⚠ SOLAR FLARE IN ${Math.ceil(game.flare.warnIn)}s — clear of Sol Prime!`;
  ctx.fillStyle = game.flare.active ? 'rgba(180,20,10,0.85)' : 'rgba(180,120,10,0.85)';
  const w = ctx.measureText(text).width + 36;
  roundRect(ctx, (CANVAS_W - w) / 2, 62, w, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(text, CANVAS_W / 2, 82);
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3,5,14,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(title, CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = `19px ${FONT}`;
  lines.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, 300 + i * 30));
}

function drawTitle(ctx, game) {
  overlay(ctx, 'STELLAR DRIFT', [
    'Pilot a survey ship across a procedurally mapped star system.',
    'Chart all 8 sites — Aurelia to Solace — and bring the cargo home.',
    '',
    'W / ↑ thrust    A D steer    S brake    E or click: scan a planet',
    'Dock at Helios or Bastion Station to refuel. Mind the asteroids —',
    'and clear of Sol Prime when a solar flare is warned.',
    '',
    'Press ENTER to launch',
  ], '#ffd75e');
  ctx.fillStyle = '#8fd8ff';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('8 sites · 8 resources · 2 stations · 3 asteroid fields · solar flares', CANVAS_W / 2, 520);
}

function drawComplete(ctx, game) {
  overlay(ctx, '★ SURVEY COMPLETE ★', [
    `All ${SURVEY_GOAL} sites charted in ${fmtTime(game.time)}.`,
    `Final cargo: ${game.cargo} t of resources · ${game.credits} credits earned.`,
    `Hull ${Math.round(game.ship.hull)}% · fuel ${Math.round(game.ship.fuel)}% remaining.`,
    '',
    'The star map is yours, Surveyor. Press R to fly it again.',
  ], '#8dff9a');
}

function drawWrecked(ctx, game) {
  overlay(ctx, 'SHIP LOST', [
    'Your hull gave out among the stars.',
    `Sites charted: ${SITES.filter((s) => s.surveyed).length}/${SURVEY_GOAL} · ${game.credits} credits banked.`,
    '',
    'Press R to launch a fresh survey.',
  ], '#ff5a4a');
}

/** Draw one frame of the game. `t` is seconds since load (drives twinkle). */
export function drawGame(ctx, game, t) {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const cam = cameraFor(game.ship);
  drawStars(ctx, cam, game.stars, t);
  drawSun(ctx, cam, t, game.flare);
  drawAsteroids(ctx, cam, game.asteroids);
  for (const st of STATIONS) drawStation(ctx, cam, st, t);
  for (const s of SITES) drawPlanet(ctx, cam, s, t);
  drawNavMarker(ctx, cam, game.navMarker, t);
  drawParticles(ctx, cam, game.particles);
  drawScanBeam(ctx, cam, game, t);
  drawShip(ctx, cam, game.ship, t);
  drawHUD(ctx, game);
  drawLog(ctx, game);
  drawMinimap(ctx, game);
  drawHints(ctx, game);
  drawFlareBanner(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  else if (game.screen === 'complete') drawComplete(ctx, game);
  else if (game.screen === 'wrecked') drawWrecked(ctx, game);
}

function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + amt);
  const g = Math.min(255, ((n >> 8) & 255) + amt);
  const b = Math.min(255, (n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

function darken(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, ((n >> 16) & 255) - amt);
  const g = Math.max(0, ((n >> 8) & 255) - amt);
  const b = Math.max(0, (n & 255) - amt);
  return `rgb(${r},${g},${b})`;
}
