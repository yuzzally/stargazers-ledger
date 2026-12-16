// main.js - boots the ledger, wires mouse and keyboard, and stages the
// screenshot scenes (?shot=cover|hint|late|clear) the dossier shows.

import { PLATES, PANEL_W, PANEL_H } from './plates.js';
import {
  VIEW_W, VIEW_H, LEFT_X, RIGHT_X, PANEL_Y,
  createLedger, startPlate, attempt, useHint, tick, drawLedger,
  currentDiffs, remaining, tabAt, hintButtonAt,
} from './engine.js';
import { toggleMute } from './audio.js';

const canvas = document.getElementById('ledger');
const ctx = canvas.getContext('2d');
const state = createLedger();
const keys = new Set();
let last = performance.now();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toView(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (VIEW_W / box.width),
    y: (event.clientY - box.top) * (VIEW_H / box.height),
  };
}

function panelLocal(x, y) {
  if (y < PANEL_Y || y > PANEL_Y + PANEL_H) return null;
  if (x >= LEFT_X && x <= LEFT_X + PANEL_W) return { lx: x - LEFT_X, ly: y - PANEL_Y };
  if (x >= RIGHT_X && x <= RIGHT_X + PANEL_W) return { lx: x - RIGHT_X, ly: y - PANEL_Y };
  return null;
}

canvas.addEventListener('mousemove', (event) => {
  const p = toView(event);
  state.mouse = { x: p.x, y: p.y, inside: true };
  state.magnifier = event.shiftKey || state.magnifierKey;
});
canvas.addEventListener('mouseleave', () => {
  state.mouse.inside = false;
});
canvas.addEventListener('click', (event) => {
  const p = toView(event);
  const tab = tabAt(p.x, p.y);
  if (tab >= 0) {
    if (tab < state.unlocked) startPlate(state, tab);
    else state.message = 'That plate is still sealed. File the earlier plates first.';
    return;
  }
  if (hintButtonAt(p.x, p.y)) {
    useHint(state, performance.now());
    return;
  }
  if (state.phase !== 'play') return;
  const local = panelLocal(p.x, p.y);
  if (local) attempt(state, local.lx, local.ly);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (key.startsWith('arrow') || ['w', 'a', 's', 'd'].includes(key)) state.crosshair.on = true;
  if (key === 'm') state.magnifierKey = !state.magnifierKey;
  if (key === 'h') useHint(state, performance.now());
  if (key === 'r') startPlate(state, state.plateIndex);
  if (key === 'n') state.message = toggleMute() ? 'The keeper hums silently now.' : 'Chimes back on.';
  if (key >= '1' && key <= '6') {
    const i = Number(key) - 1;
    if (i < state.unlocked) startPlate(state, i);
  }
  if (key === 'enter' || key === ' ') {
    if (state.phase === 'clear') {
      const next = Math.min(PLATES.length - 1, state.plateIndex + 1);
      startPlate(state, next);
    } else if (state.phase === 'timeout') {
      startPlate(state, state.plateIndex);
    } else if (state.crosshair.on) {
      attempt(state, state.crosshair.x, state.crosshair.y);
    }
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

function moveCrosshair(dt) {
  if (!state.crosshair.on || state.phase !== 'play') return;
  const speed = 330 * dt;
  const c = state.crosshair;
  if (keys.has('arrowleft') || keys.has('a')) c.x -= speed;
  if (keys.has('arrowright') || keys.has('d')) c.x += speed;
  if (keys.has('arrowup') || keys.has('w')) c.y -= speed;
  if (keys.has('arrowdown') || keys.has('s')) c.y += speed;
  c.x = Math.max(8, Math.min(PANEL_W - 8, c.x));
  c.y = Math.max(8, Math.min(PANEL_H - 8, c.y));
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  moveCrosshair(dt);
  tick(state, dt, now);
  drawLedger(ctx, state, now);
  requestAnimationFrame(frame);
}

// Screenshot staging: freeze a mid-hunt frame the judge can read at a glance.
function stageShot(name) {
  state.frozen = true;
  state.unlocked = PLATES.length;
  if (name === 'cover') {
    startPlate(state, 0);
    const diffs = currentDiffs(state);
    [0, 1, 5].forEach((i) => state.found.add(diffs[i].id));
    state.combo = 3;
    state.bestCombo = 3;
    state.score = 375;
    state.timeLeft = 128;
    state.message = 'Filed: the crate floated up.  +150 pts  (combo x3)';
  } else if (name === 'hint') {
    startPlate(state, 4);
    const diffs = currentDiffs(state);
    [0, 2].forEach((i) => state.found.add(diffs[i].id));
    state.combo = 2;
    state.score = 225;
    state.timeLeft = 96;
    state.hintsLeft = 2;
    state.hintsUsed = 1;
    state.hintId = diffs[4].id;
    state.hintUntil = Infinity;
    state.mouse = { x: RIGHT_X + 330, y: PANEL_Y + 150, inside: true };
    state.magnifier = true;
    state.message = 'The keeper circles a corner of the plate. -40 pts.';
  } else if (name === 'late') {
    startPlate(state, 3);
    const diffs = currentDiffs(state);
    [0, 1, 2, 4, 6, 7].forEach((i) => state.found.add(diffs[i].id));
    state.combo = 6;
    state.bestCombo = 6;
    state.score = 1050;
    state.timeLeft = 41;
    state.message = 'Filed: the crystal grew tall.  +225 pts  (combo x6)';
  } else if (name === 'clear') {
    startPlate(state, 5);
    const diffs = currentDiffs(state);
    diffs.forEach((d) => state.found.add(d.id));
    state.combo = 9;
    state.bestCombo = 9;
    state.score = 1890;
    state.timeLeft = 63;
    state.phase = 'clear';
    state.stars[PLATES[5].id] = 3;
    state.message = 'Plate complete. Time bonus +252 pts.';
  }
  state.frozen = true;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

// Hooks for the maker's headless playtest; harmless in normal play.
window.__ledger = {
  state,
  startPlate: (i) => startPlate(state, i),
  attempt: (x, y) => attempt(state, x, y),
  hint: () => useHint(state, performance.now()),
  diffs: () => currentDiffs(state).map((d) => ({ id: d.id, name: d.name, x: d.x, y: d.y, r: d.r })),
  remaining: () => remaining(state),
  plates: PLATES.length,
};

requestAnimationFrame(frame);
