// audio.js - tiny WebAudio chimes for the ledger. No files, no network.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type, gain) {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime + at;
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function chimeFound(combo) {
  const base = 660 + Math.min(combo, 8) * 55;
  tone(base, 0, 0.22, 'sine', 0.14);
  tone(base * 1.5, 0.07, 0.28, 'sine', 0.11);
  tone(base * 2, 0.14, 0.34, 'triangle', 0.07);
}

export function thudMiss() {
  tone(150, 0, 0.18, 'triangle', 0.13);
  tone(105, 0.05, 0.22, 'triangle', 0.1);
}

export function hintBell() {
  tone(1180, 0, 0.4, 'sine', 0.09);
  tone(1180, 0.16, 0.4, 'sine', 0.06);
}

export function fanfareClear() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.42, 'triangle', 0.12));
  tone(1318, 0.48, 0.6, 'sine', 0.1);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
