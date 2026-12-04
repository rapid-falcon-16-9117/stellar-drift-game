// input.js — Stellar Drift: keyboard + mouse. W/Up thrusts, A/D (or Left/Right)
// steer, S/Down brakes, E scans the nearest site in range, Enter starts or
// restarts, R restarts after a wreck. A mouse click scans a site in range, or
// drops a navigation marker anywhere else.

export function emptyInput() {
  return { thrust: false, left: false, right: false, brake: false };
}

/** Live keyboard state, read every frame. */
export function createKeys() {
  return {
    thrust: false,
    left: false,
    right: false,
    brake: false,
    scan: false,
    confirm: false,
    restart: false,
  };
}

const KEYMAP = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyE: 'scan',
  Enter: 'confirm',
  KeyR: 'restart',
};

/** Attach keyboard listeners to `keys`. Returns a detach function. */
export function initKeyboard(keys) {
  const down = (e) => {
    const field = KEYMAP[e.code];
    if (!field) return;
    keys[field] = true;
    e.preventDefault();
  };
  const up = (e) => {
    const field = KEYMAP[e.code];
    if (!field) return;
    keys[field] = false;
    e.preventDefault();
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

/**
 * Read the held keys as a ship input. `scan`/`confirm`/`restart` are edges:
 * consume them here so one press fires once.
 */
export function readLiveInput(keys) {
  const input = {
    thrust: keys.thrust,
    left: keys.left,
    right: keys.right,
    brake: keys.brake,
  };
  const edges = {
    scan: keys.scan,
    confirm: keys.confirm,
    restart: keys.restart,
  };
  keys.scan = false;
  keys.confirm = false;
  keys.restart = false;
  return { input, edges };
}

/** A click in canvas pixels; the caller converts it to world coordinates. */
export function initMouse(canvas, onClick) {
  const handler = (e) => {
    const rect = canvas.getBoundingClientRect();
    onClick(e.clientX - rect.left, e.clientY - rect.top);
  };
  canvas.addEventListener('click', handler);
  return () => canvas.removeEventListener('click', handler);
}
