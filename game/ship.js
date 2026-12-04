// ship.js — Stellar Drift: the survey ship. Newtonian drift on purpose: thrust
// pushes you forward, nothing stops you but the brake, and every burn costs fuel.

import { WORLD_W, WORLD_H, dist } from './world.js';

export const SHIP_START = { x: 800, y: 1600, angle: 0 };
export const FUEL_MAX = 100;
export const HULL_MAX = 100;
export const THRUST = 260;
export const TURN_RATE = 3.4;
export const BRAKE = 0.92;
export const FUEL_BURN = 6;
export const FUEL_BRAKE = 2;

/** A fresh ship, parked beside Helios Station with full tanks. */
export function createShip() {
  return {
    x: SHIP_START.x,
    y: SHIP_START.y,
    vx: 0,
    vy: 0,
    angle: SHIP_START.angle,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    thrusting: false,
    braking: false,
    docked: false,
  };
}

/**
 * Step the ship one tick. `input` carries thrust/left/right/brake booleans.
 * Returns the fuel burned this tick (so the game can show it).
 */
export function stepShip(ship, input, dt) {
  let burned = 0;
  ship.thrusting = false;
  ship.braking = false;
  if (input.left) ship.angle -= TURN_RATE * dt;
  if (input.right) ship.angle += TURN_RATE * dt;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
    ship.thrusting = true;
    burned = FUEL_BURN * dt;
  }
  if (input.brake) {
    ship.vx *= Math.pow(BRAKE, dt * 60);
    ship.vy *= Math.pow(BRAKE, dt * 60);
    if (ship.fuel > 0) {
      ship.fuel = Math.max(0, ship.fuel - FUEL_BRAKE * dt);
      burned += FUEL_BRAKE * dt;
    }
    ship.braking = true;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The map has edges: bounce softly off them instead of flying into the void.
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 30) { ship.x = WORLD_W - 30; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 30) { ship.y = WORLD_H - 30; ship.vy = -Math.abs(ship.vy) * 0.5; }
  return burned;
}

/**
 * Bounce off a solid body (planet, sun, station) and report the impact speed,
 * so the caller can charge hull damage on hard hits.
 */
export function collideCircle(ship, cx, cy, cr) {
  const d = dist(ship.x, ship.y, cx, cy);
  const min = cr + 14;
  if (d >= min || d === 0) return 0;
  const nx = (ship.x - cx) / d;
  const ny = (ship.y - cy) / d;
  const speed = Math.hypot(ship.vx, ship.vy);
  const into = ship.vx * nx + ship.vy * ny;
  if (into < 0) {
    ship.vx -= 2 * into * nx;
    ship.vy -= 2 * into * ny;
    ship.vx *= 0.55;
    ship.vy *= 0.55;
  }
  ship.x = cx + nx * min;
  ship.y = cy + ny * min;
  return speed;
}
