// audio.js — tiny WebAudio synth: card snaps, hits, Bloom chimes, a soft
// train-whistle for victories. No audio files, no network.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfx(name) {
  switch (name) {
    case "card": tone(660, 0.09, "triangle", 0.1, 0, 880); break;
    case "hit": tone(180, 0.14, "square", 0.08, 0, 90); break;
    case "block": tone(320, 0.1, "triangle", 0.09); tone(480, 0.12, "triangle", 0.07, 0.05); break;
    case "bloom": [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, "sine", 0.1, i * 0.07)); break;
    case "hurt": tone(240, 0.18, "sawtooth", 0.07, 0, 140); break;
    case "coin": tone(1180, 0.09, "square", 0.05); tone(1568, 0.16, "square", 0.05, 0.07); break;
    case "whistle": tone(740, 0.5, "sine", 0.1); tone(932, 0.5, "sine", 0.08); break;
    case "win": [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, "triangle", 0.11, i * 0.13)); break;
    case "lose": [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.1, i * 0.18)); break;
    case "click": tone(520, 0.05, "triangle", 0.06); break;
    case "turn": tone(440, 0.08, "triangle", 0.07); tone(587, 0.1, "triangle", 0.07, 0.06); break;
    default: break;
  }
}
