// audio.js — Stellar Drift: tiny WebAudio bleeps, synthesised in code (no audio
// files, no network). A thrust rumble, a scan ping, a discovery chime, a docking
// clunk and a hull alarm. Silent until the first key or click, as browsers want.

let ctx = null;
let muted = false;

/** Start the audio context on the first user gesture. Safe to call often. */
export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

/** Toggle sound on/off. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** One oscillator blip: frequency, seconds, wave shape, volume. */
function blip(freq, dur, type, vol, when = 0) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio is garnish: never let a sound break the game.
  }
}

/** The named game sounds, each a small chord of blips. */
export function playSound(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'thrust':
      blip(70, 0.12, 'sawtooth', 0.05);
      break;
    case 'scan':
      blip(880, 0.1, 'sine', 0.08);
      blip(1320, 0.14, 'sine', 0.06, 0.09);
      break;
    case 'discover':
      blip(523, 0.12, 'triangle', 0.1);
      blip(659, 0.12, 'triangle', 0.1, 0.1);
      blip(784, 0.22, 'triangle', 0.1, 0.2);
      break;
    case 'dock':
      blip(220, 0.15, 'square', 0.06);
      blip(330, 0.2, 'square', 0.05, 0.12);
      break;
    case 'alarm':
      blip(440, 0.1, 'square', 0.07);
      blip(440, 0.1, 'square', 0.07, 0.15);
      break;
    case 'hit':
      blip(120, 0.18, 'sawtooth', 0.09);
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.25, 'triangle', 0.1, i * 0.12));
      break;
    default:
      break;
  }
}
