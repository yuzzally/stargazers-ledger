// engine.js - the ledger's rules and its whole frame: two plates side by
// side, gold markers on both, a big counter of what remains, the found
// list, timer pressure, hints, combo scoring and scene unlocks.

import { PLATES, PANEL_W, PANEL_H, plateDifferences, TOTAL_DIFFERENCES } from './plates.js';
import { paintPlate } from './paint.js';
import { chimeFound, thudMiss, hintBell, fanfareClear } from './audio.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const LEFT_X = 26;
export const RIGHT_X = VIEW_W - 26 - PANEL_W;
export const PANEL_Y = 108;

const GOLD = '#ffc93a';
const INK = '#f4ecd8';
const DIM = '#b8b2d8';

export function createLedger() {
  return {
    plateIndex: 0,
    found: new Set(),
    score: 0,
    combo: 0,
    bestCombo: 0,
    misses: 0,
    hintsLeft: 3,
    hintsUsed: 0,
    timeLeft: PLATES[0].time,
    phase: 'play', // play | clear | timeout
    message: PLATES[0].keeper,
    unlocked: 1,
    stars: {},
    particles: [],
    rings: [],
    shake: 0,
    hintId: null,
    hintUntil: 0,
    crosshair: { x: PANEL_W / 2, y: PANEL_H / 2, on: false },
    mouse: { x: 0, y: 0, inside: false },
    magnifier: false,
    frozen: false,
    elapsed: 0,
  };
}

export function currentPlate(state) {
  return PLATES[state.plateIndex];
}

export function currentDiffs(state) {
  return plateDifferences(currentPlate(state));
}

export function remaining(state) {
  return currentDiffs(state).length - state.found.size;
}

export function startPlate(state, index) {
  state.plateIndex = index;
  state.found = new Set();
  state.combo = 0;
  state.misses = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.timeLeft = PLATES[index].time;
  state.phase = 'play';
  state.message = PLATES[index].keeper;
  state.hintId = null;
  state.particles = [];
  state.rings = [];
  state.elapsed = 0;
}

function burst(state, x, y) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const sp = 46 + (i % 5) * 22;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 34,
      life: 0.75,
      age: 0,
      r: 2 + (i % 3),
    });
  }
}

export function attempt(state, localX, localY) {
  if (state.phase !== 'play') return 'idle';
  const diffs = currentDiffs(state);
  let best = null;
  let bestDist = Infinity;
  for (const d of diffs) {
    if (state.found.has(d.id)) continue;
    const dist = Math.hypot(localX - d.x, localY - d.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  if (best && bestDist <= best.r + 14) {
    state.found.add(best.id);
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    state.message = 'Filed: ' + best.name + '.  +' + gained + ' pts' +
      (state.combo > 1 ? '  (combo x' + state.combo + ')' : '');
    if (state.hintId === best.id) state.hintId = null;
    burst(state, LEFT_X + best.x, PANEL_Y + best.y);
    burst(state, RIGHT_X + best.x, PANEL_Y + best.y);
    state.rings.push({ x: best.x, y: best.y, age: 0 });
    chimeFound(state.combo);
    if (remaining(state) === 0) clearPlate(state);
    return 'found';
  }
  const already = diffs.some((d) => state.found.has(d.id) &&
    Math.hypot(localX - d.x, localY - d.y) <= d.r + 14);
  if (already) {
    state.message = 'That one is already filed in the ledger.';
    return 'again';
  }
  state.misses += 1;
  state.combo = 0;
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  state.shake = 0.35;
  state.message = 'Not a difference. The keeper docks 5 seconds.';
  thudMiss();
  if (state.timeLeft <= 0) timeOut(state);
  return 'miss';
}

function clearPlate(state) {
  state.phase = 'clear';
  const bonus = Math.round(state.timeLeft) * 4;
  state.score += bonus;
  const stars = state.misses === 0 && state.hintsUsed === 0 ? 3
    : state.misses <= 3 ? 2 : 1;
  const id = currentPlate(state).id;
  state.stars[id] = Math.max(state.stars[id] || 0, stars);
  state.unlocked = Math.max(state.unlocked, Math.min(PLATES.length, state.plateIndex + 2));
  state.message = 'Plate complete. Time bonus +' + bonus + ' pts.';
  fanfareClear();
}

function timeOut(state) {
  state.phase = 'timeout';
  state.message = 'The lamp burned out with ' + remaining(state) + ' still unfiled.';
}

export function useHint(state, now) {
  if (state.phase !== 'play' || state.hintsLeft <= 0) return false;
  const open = currentDiffs(state).filter((d) => !state.found.has(d.id));
  if (!open.length) return false;
  const pick = open[Math.floor(Math.random() * open.length)];
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 40);
  state.hintId = pick.id;
  state.hintUntil = now + 2600;
  state.message = 'The keeper circles a corner of the plate. -40 pts.';
  hintBell();
  return true;
}

export function tick(state, dt, now) {
  if (state.frozen) return;
  state.elapsed += dt;
  if (state.phase === 'play') {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      timeOut(state);
    }
  }
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (state.hintId && now > state.hintUntil) state.hintId = null;
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.rings) r.age += dt;
  state.rings = state.rings.filter((r) => r.age < 0.8);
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

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = (weight || 700) + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawPanel(ctx, state, side, ox, now) {
  ctx.save();
  roundRect(ctx, ox, PANEL_Y, PANEL_W, PANEL_H, 16);
  ctx.clip();
  ctx.translate(ox, PANEL_Y);
  paintPlate(ctx, currentPlate(state), side);

  const diffs = currentDiffs(state);
  for (const d of diffs) {
    if (!state.found.has(d.id)) continue;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20,16,40,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r + 3.4, 0, Math.PI * 2);
    ctx.stroke();
    // Green tick badge on the ring.
    const bx = d.x + d.r * 0.72;
    const by = d.y - d.r * 0.72;
    ctx.fillStyle = '#2fae5f';
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - 5, by);
    ctx.lineTo(bx - 1.4, by + 4);
    ctx.lineTo(bx + 5.5, by - 4.5);
    ctx.stroke();
  }

  for (const r of state.rings) {
    const t = r.age / 0.8;
    ctx.strokeStyle = 'rgba(255,201,58,' + (1 - t).toFixed(3) + ')';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 18 + t * 46, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (state.hintId) {
    const d = diffs.find((q) => q.id === state.hintId);
    if (d) {
      const pulse = 52 + Math.sin(now / 160) * 7;
      ctx.strokeStyle = 'rgba(255,120,170,0.95)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(d.x, d.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  if (state.crosshair.on && state.phase === 'play') {
    const c = state.crosshair;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 17, 0, Math.PI * 2);
    ctx.moveTo(c.x - 26, c.y);
    ctx.lineTo(c.x - 8, c.y);
    ctx.moveTo(c.x + 8, c.y);
    ctx.lineTo(c.x + 26, c.y);
    ctx.moveTo(c.x, c.y - 26);
    ctx.lineTo(c.x, c.y - 8);
    ctx.moveTo(c.x, c.y + 8);
    ctx.lineTo(c.x, c.y + 26);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,201,58,0.75)';
  ctx.lineWidth = 2.4;
  roundRect(ctx, ox, PANEL_Y, PANEL_W, PANEL_H, 16);
  ctx.stroke();
  text(ctx, side === 0 ? 'THE FILED PLATE' : 'THE COPIED PLATE', ox + 14, PANEL_Y + 20, 15, 'rgba(255,246,220,0.92)', 'left', 700);
}

function drawMagnifier(ctx, state) {
  if (!state.magnifier || !state.mouse.inside || state.phase !== 'play') return;
  const mx = state.mouse.x;
  const my = state.mouse.y;
  const onLeft = mx >= LEFT_X && mx <= LEFT_X + PANEL_W;
  const onRight = mx >= RIGHT_X && mx <= RIGHT_X + PANEL_W;
  if ((!onLeft && !onRight) || my < PANEL_Y || my > PANEL_Y + PANEL_H) return;
  const ox = onLeft ? LEFT_X : RIGHT_X;
  const side = onLeft ? 0 : 1;
  const lx = mx - ox;
  const ly = my - PANEL_Y;
  const R = 92;
  const zoom = 2.1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(mx - lx * zoom, my - ly * zoom);
  ctx.scale(zoom, zoom);
  paintPlate(ctx, currentPlate(state), side);
  ctx.restore();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(mx, my, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mx + R * 0.7, my + R * 0.7);
  ctx.lineTo(mx + R * 0.7 + 34, my + R * 0.7 + 34);
  ctx.stroke();
}

function drawHeader(ctx, state) {
  text(ctx, "THE STARGAZER'S LEDGER", 26, 34, 31, INK, 'left', 700);
  text(ctx, currentPlate(state).title + '  -  spot the difference', 26, 66, 17, DIM, 'left', 400);

  // Plate tabs.
  let tx = 560;
  PLATES.forEach((plate, i) => {
    const w = 104;
    const active = i === state.plateIndex;
    const locked = i >= state.unlocked;
    ctx.fillStyle = active ? GOLD : locked ? 'rgba(70,64,110,0.55)' : 'rgba(90,82,150,0.75)';
    roundRect(ctx, tx, 16, w, 34, 9);
    ctx.fill();
    const label = locked ? 'LOCKED' : 'PLATE ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][i];
    text(ctx, label, tx + w / 2, 34, 15, active ? '#241a08' : INK, 'center', 700);
    const stars = state.stars[plate.id] || 0;
    if (stars) text(ctx, '★'.repeat(stars), tx + w / 2, 64, 14, GOLD, 'center', 700);
    tx += w + 8;
  });

  // Timer bar.
  const frac = Math.max(0, state.timeLeft / currentPlate(state).time);
  ctx.fillStyle = 'rgba(70,64,110,0.7)';
  roundRect(ctx, 26, 84, 500, 12, 6);
  ctx.fill();
  ctx.fillStyle = frac < 0.22 ? '#ff6a6a' : frac < 0.45 ? '#ffb35c' : '#3fa7a0';
  if (frac > 0.01) {
    roundRect(ctx, 26, 84, 500 * frac, 12, 6);
    ctx.fill();
  }
  const secs = Math.ceil(state.timeLeft);
  const clock = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  text(ctx, clock, 540, 90, 19, frac < 0.22 ? '#ff8a8a' : INK, 'left', 700);
}

function drawCounter(ctx, state) {
  const cx = VIEW_W / 2;
  const cy = PANEL_Y + PANEL_H / 2;
  ctx.fillStyle = '#1d1740';
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, String(remaining(state)), cx, cy - 14, 52, GOLD, 'center', 700);
  text(ctx, 'LEFT', cx, cy + 26, 19, INK, 'center', 700);
  text(ctx, 'of ' + currentDiffs(state).length, cx, cy + 76, 15, DIM, 'center', 400);
}

function drawFooter(ctx, state) {
  const y = PANEL_Y + PANEL_H + 18;
  const diffs = currentDiffs(state);
  text(ctx, 'FOUND ' + state.found.size + ' / ' + diffs.length, 26, y + 8, 19, GOLD, 'left', 700);
  text(ctx, 'SCORE ' + state.score, 196, y + 8, 19, INK, 'left', 700);
  text(ctx, 'COMBO x' + Math.max(1, state.combo), 356, y + 8, 19, state.combo > 1 ? '#7ae8d8' : DIM, 'left', 700);

  // Hint button.
  ctx.fillStyle = state.hintsLeft > 0 ? 'rgba(201,79,109,0.9)' : 'rgba(70,64,110,0.6)';
  roundRect(ctx, 520, y - 8, 168, 36, 10);
  ctx.fill();
  text(ctx, 'HINT (' + state.hintsLeft + ')  [H]', 604, y + 10, 17, '#ffffff', 'center', 700);

  text(ctx, state.message, 712, y + 8, 17, INK, 'left', 400);

  // Found list chips.
  let cx = 26;
  const cy = y + 52;
  for (const d of diffs) {
    const got = state.found.has(d.id);
    const label = got ? '✓ ' + d.name : '· · ·';
    ctx.font = '600 14px Georgia, serif';
    const w = Math.min(300, ctx.measureText(label).width + 22);
    if (cx + w > VIEW_W - 26) break;
    ctx.fillStyle = got ? 'rgba(47,174,95,0.28)' : 'rgba(70,64,110,0.45)';
    roundRect(ctx, cx, cy - 14, w, 28, 8);
    ctx.fill();
    text(ctx, label, cx + w / 2, cy, 14, got ? '#b8f2cc' : DIM, 'center', 600);
    cx += w + 8;
  }
  text(ctx, 'Click either plate  ·  Arrows/WASD + Enter  ·  Hold Shift or M: magnifier  ·  1-6: plates  ·  R: restart  ·  ' +
    TOTAL_DIFFERENCES + ' differences in the ledger',
    26, VIEW_H - 16, 14.5, DIM, 'left', 400);
}

function drawOverlay(ctx, state) {
  if (state.phase === 'play') return;
  ctx.fillStyle = 'rgba(12,9,32,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2;
  ctx.fillStyle = '#1d1740';
  roundRect(ctx, cx - 320, cy - 150, 640, 300, 20);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  roundRect(ctx, cx - 320, cy - 150, 640, 300, 20);
  ctx.stroke();
  if (state.phase === 'clear') {
    const stars = state.stars[currentPlate(state).id] || 1;
    text(ctx, 'PLATE COMPLETE', cx, cy - 96, 40, GOLD, 'center', 700);
    text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), cx, cy - 44, 44, GOLD, 'center', 700);
    text(ctx, currentPlate(state).title + ' filed, all ' + currentDiffs(state).length + ' differences found.',
      cx, cy + 6, 19, INK, 'center', 400);
    text(ctx, 'Score ' + state.score + '   ·   Best combo x' + Math.max(1, state.bestCombo) +
      '   ·   Misses ' + state.misses, cx, cy + 42, 18, DIM, 'center', 400);
    const last = state.plateIndex >= PLATES.length - 1;
    text(ctx, last ? 'The ledger is complete. Press R to replay this plate.'
      : 'Press Enter for the next plate, or R to replay.', cx, cy + 96, 19, INK, 'center', 700);
  } else {
    text(ctx, 'THE LAMP BURNED OUT', cx, cy - 96, 38, '#ff8a8a', 'center', 700);
    text(ctx, remaining(state) + ' differences still unfiled on ' + currentPlate(state).title + '.',
      cx, cy - 30, 20, INK, 'center', 400);
    text(ctx, 'Score ' + state.score + '   ·   Found ' + state.found.size + ' / ' + currentDiffs(state).length,
      cx, cy + 14, 18, DIM, 'center', 400);
    text(ctx, 'Press Enter or R to try the plate again.', cx, cy + 84, 19, INK, 'center', 700);
  }
}

export function drawLedger(ctx, state, now) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#171233');
  bg.addColorStop(1, '#241a4d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 14;
    ctx.translate(Math.sin(now / 24) * s, Math.cos(now / 31) * s * 0.6);
  }
  drawHeader(ctx, state);
  drawPanel(ctx, state, 0, LEFT_X, now);
  drawPanel(ctx, state, 1, RIGHT_X, now);
  drawCounter(ctx, state);
  drawFooter(ctx, state);
  ctx.restore();

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawMagnifier(ctx, state);
  drawOverlay(ctx, state);
}

export function tabAt(x, y) {
  if (y < 16 || y > 50) return -1;
  let tx = 560;
  for (let i = 0; i < PLATES.length; i++) {
    if (x >= tx && x <= tx + 104) return i;
    tx += 112;
  }
  return -1;
}

export function hintButtonAt(x, y) {
  const top = PANEL_Y + PANEL_H + 10;
  return x >= 520 && x <= 688 && y >= top && y <= top + 36;
}
