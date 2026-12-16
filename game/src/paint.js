// paint.js - every brush stroke of the ledger. Backdrops, then props,
// painted identically for both panels except where a prop carries an alt.

import { PANEL_W, PANEL_H } from './plates.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function hillPath(ctx, baseY, amp, seed) {
  const rnd = seeded(seed);
  ctx.beginPath();
  ctx.moveTo(0, PANEL_H);
  ctx.lineTo(0, baseY);
  for (let x = 0; x <= PANEL_W; x += 46) {
    ctx.quadraticCurveTo(x + 23, baseY - amp * (0.4 + rnd()), x + 46, baseY - amp * rnd() * 0.5);
  }
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.closePath();
}

export function paintBackdrop(ctx, plate) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, plate.sky[0]);
  grad.addColorStop(0.55, plate.sky[1]);
  grad.addColorStop(1, plate.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Starfield / speckle dust, same seed for both panels.
  const rnd = seeded(plate.id.length * 977 + 41);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * PANEL_W;
    const y = rnd() * 250;
    const r = 0.7 + rnd() * 1.5;
    ctx.globalAlpha = 0.25 + rnd() * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (plate.backdrop === 'crater' || plate.backdrop === 'night') {
    // A pale milky band across the sky.
    ctx.save();
    ctx.translate(PANEL_W / 2, 120);
    ctx.rotate(-0.32);
    const band = ctx.createLinearGradient(0, -46, 0, 46);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, 'rgba(220,228,255,0.20)');
    band.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-PANEL_W, -46, PANEL_W * 2, 92);
    ctx.restore();
  }

  ctx.fillStyle = plate.far;
  hillPath(ctx, 300, 66, plate.id.length * 131 + 7);
  ctx.fill();
  ctx.fillStyle = plate.near;
  hillPath(ctx, 356, 44, plate.id.length * 271 + 13);
  ctx.fill();

  const ground = ctx.createLinearGradient(0, 372, 0, PANEL_H);
  ground.addColorStop(0, plate.groundHi);
  ground.addColorStop(1, plate.ground);
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, PANEL_H);
  ctx.lineTo(0, 392);
  ctx.quadraticCurveTo(PANEL_W * 0.3, 372, PANEL_W * 0.55, 390);
  ctx.quadraticCurveTo(PANEL_W * 0.82, 406, PANEL_W, 390);
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.closePath();
  ctx.fill();

  // Ground texture flecks.
  const fleck = seeded(plate.id.length * 613 + 3);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  for (let i = 0; i < 70; i++) {
    ctx.fillRect(fleck() * PANEL_W, 396 + fleck() * 50, 3 + fleck() * 6, 2);
  }
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

const PAINTERS = {
  star(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 11 : 4.6;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, 0, 3, 'rgba(255,255,255,0.85)');
    ctx.restore();
  },
  moon(ctx, p) {
    circle(ctx, p.x, p.y, 26 * p.s, p.c);
    circle(ctx, p.x + 11 * p.s, p.y - 6 * p.s, 21 * p.s, 'rgba(20,26,61,0.28)');
    circle(ctx, p.x - 8 * p.s, p.y + 7 * p.s, 4.5 * p.s, 'rgba(120,100,60,0.35)');
    circle(ctx, p.x - 2 * p.s, p.y - 11 * p.s, 3.4 * p.s, 'rgba(120,100,60,0.3)');
  },
  sun(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.strokeStyle = p.c;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
      ctx.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
      ctx.stroke();
    }
    circle(ctx, 0, 0, 25, p.c);
    circle(ctx, 0, 0, 18, 'rgba(255,255,255,0.45)');
    ctx.restore();
  },
  planet(ctx, p) {
    circle(ctx, p.x, p.y, 24 * p.s, p.c);
    ctx.strokeStyle = 'rgba(255,240,210,0.9)';
    ctx.lineWidth = 5 * p.s;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3 * p.s, 40 * p.s, 11 * p.s, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, p.x - 8 * p.s, p.y - 6 * p.s, 6 * p.s, 'rgba(255,255,255,0.35)');
  },
  comet(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    const tail = ctx.createLinearGradient(0, 0, -86, 34);
    tail.addColorStop(0, p.c);
    tail.addColorStop(1, 'rgba(160,210,255,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.lineTo(-88, 40);
    ctx.lineTo(-70, 8);
    ctx.lineTo(2, 8);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, 0, 10, '#ffffff');
    circle(ctx, 0, 0, 6, p.c);
    ctx.restore();
  },
  cloud(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.globalAlpha = 0.92;
    circle(ctx, -26, 4, 17, p.c);
    circle(ctx, 0, -6, 23, p.c);
    circle(ctx, 28, 4, 18, p.c);
    rect(ctx, -40, 2, 82, 14, p.c);
    ctx.restore();
  },
  bird(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    ctx.strokeStyle = p.c;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-7, -8, 0, 0);
    ctx.quadraticCurveTo(7, -8, 16, 2);
    ctx.stroke();
    circle(ctx, 2, 1, 3.4, p.c);
    ctx.restore();
  },
  pine(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -4, 26, 8, 22, '#4a3423');
    tri(ctx, 0, -58, -26, -6, 26, -6, p.c);
    tri(ctx, 0, -38, -31, 16, 31, 16, shade(p.c, 1.18));
    tri(ctx, 0, -14, -35, 40, 35, 40, shade(p.c, 0.86));
    ctx.restore();
  },
  roundTree(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -5, 18, 10, 40, '#4a3423');
    circle(ctx, -24, -6, 27, shade(p.c, 0.85));
    circle(ctx, 24, -8, 28, shade(p.c, 0.95));
    circle(ctx, 0, -34, 34, p.c);
    circle(ctx, -10, -42, 5, 'rgba(255,255,255,0.28)');
    circle(ctx, 14, -22, 4, 'rgba(255,220,150,0.8)');
    circle(ctx, -22, -16, 4, 'rgba(255,220,150,0.7)');
    ctx.restore();
  },
  mushroom(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -8, -2, 16, 30, '#f2e6cf');
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(0, 0, 30, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    circle(ctx, -13, -16, 5.5, 'rgba(255,255,255,0.9)');
    circle(ctx, 9, -22, 4.4, 'rgba(255,255,255,0.9)');
    circle(ctx, 18, -9, 3.6, 'rgba(255,255,255,0.85)');
    ctx.restore();
  },
  house(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -34, -18, 68, 52, p.c);
    tri(ctx, -42, -18, 0, -52, 42, -18, shade(p.c, 0.62));
    rect(ctx, 16, -48, 10, 20, shade(p.c, 0.75));
    rect(ctx, -8, 4, 17, 30, shade(p.c, 0.55));
    circle(ctx, 5, 19, 2.2, '#ffd97a');
    rect(ctx, -27, -8, 15, 15, '#ffe9a8');
    rect(ctx, 14, -8, 15, 15, '#ffe9a8');
    ctx.strokeStyle = shade(p.c, 0.55);
    ctx.lineWidth = 2;
    ctx.strokeRect(-27, -8, 15, 15);
    ctx.strokeRect(14, -8, 15, 15);
    ctx.restore();
  },
  dome(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -44, 6, 88, 44, shade(p.c, 0.72));
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(0, 8, 46, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    rect(ctx, -6, -42, 30, 13, shade(p.c, 0.55));
    circle(ctx, 0, -46, 5, '#ffd97a');
    rect(ctx, -9, 20, 18, 30, shade(p.c, 0.5));
    rect(ctx, -34, 18, 13, 13, '#ffe9a8');
    rect(ctx, 22, 18, 13, 13, '#ffe9a8');
    ctx.restore();
  },
  telescope(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    ctx.strokeStyle = '#3a2e22';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-20, 42);
    ctx.moveTo(0, 6);
    ctx.lineTo(20, 42);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 44);
    ctx.stroke();
    ctx.save();
    ctx.rotate(-0.62);
    rect(ctx, -8, -12, 72, 20, p.c);
    rect(ctx, 56, -14, 12, 24, shade(p.c, 0.7));
    rect(ctx, -18, -8, 12, 12, shade(p.c, 0.7));
    circle(ctx, 62, -2, 7, '#bfe8ff');
    ctx.restore();
    ctx.restore();
  },
  tower(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -17, -58, 34, 96, p.c);
    tri(ctx, -24, -58, 0, -88, 24, -58, shade(p.c, 0.62));
    rect(ctx, -9, -44, 18, 18, '#ffe9a8');
    rect(ctx, -8, 4, 16, 34, shade(p.c, 0.55));
    circle(ctx, 0, -92, 4.5, '#ffd97a');
    ctx.restore();
  },
  windmill(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    tri(ctx, -20, 44, 0, -34, 20, 44, p.c);
    rect(ctx, -8, 12, 16, 32, shade(p.c, 0.6));
    ctx.save();
    ctx.translate(0, -38);
    ctx.rotate(0.5);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      rect(ctx, -4, -52, 13, 50, '#f2e6cf');
      rect(ctx, -4, -52, 13, 9, '#c94f6d');
    }
    ctx.restore();
    circle(ctx, 0, -38, 6, shade(p.c, 0.55));
    ctx.restore();
  },
  volcano(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    tri(ctx, -104, 56, -26, -72, 30, -72, shade(p.c, 0.9));
    tri(ctx, -26, -72, 30, -72, 108, 56, p.c);
    ctx.fillStyle = '#ff8a4a';
    ctx.beginPath();
    ctx.ellipse(2, -72, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.moveTo(-6, -68);
    ctx.quadraticCurveTo(2, -30, -10, 8);
    ctx.quadraticCurveTo(4, 12, 12, -24);
    ctx.quadraticCurveTo(10, -52, 8, -68);
    ctx.closePath();
    ctx.fill();
    circle(ctx, -18, -96, 9, 'rgba(200,190,220,0.55)');
    circle(ctx, 4, -112, 12, 'rgba(200,190,220,0.45)');
    circle(ctx, 28, -98, 8, 'rgba(200,190,220,0.5)');
    ctx.restore();
  },
  rocket(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    tri(ctx, -15, 34, -30, 58, -8, 52, '#c94f6d');
    tri(ctx, 15, 34, 30, 58, 8, 52, '#c94f6d');
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(19, -30, 16, 22);
    ctx.lineTo(16, 52);
    ctx.lineTo(-16, 52);
    ctx.lineTo(-16, 22);
    ctx.quadraticCurveTo(-19, -30, 0, -62);
    ctx.fill();
    circle(ctx, 0, -18, 9, '#7ec8e8');
    ctx.strokeStyle = '#8a8a9a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -18, 9, 0, Math.PI * 2);
    ctx.stroke();
    rect(ctx, -16, 34, 32, 8, '#c94f6d');
    tri(ctx, -9, 54, 0, 82, 9, 54, '#ffb35c');
    ctx.restore();
  },
  balloon(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.strokeStyle = 'rgba(60,44,30,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 26);
    ctx.lineTo(-9, 48);
    ctx.moveTo(16, 26);
    ctx.lineTo(9, 48);
    ctx.stroke();
    rect(ctx, -11, 48, 22, 17, '#8a6a42');
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(p.c, 0.78);
    ctx.beginPath();
    ctx.ellipse(-24, 0, 9, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(24, 0, 9, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  tent(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    tri(ctx, -52, 34, 0, -44, 52, 34, p.c);
    tri(ctx, -17, 34, 0, -16, 17, 34, shade(p.c, 0.55));
    ctx.strokeStyle = shade(p.c, 0.7);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(0, -58);
    ctx.stroke();
    tri(ctx, 0, -58, 20, -52, 0, -46, '#ffd97a');
    ctx.restore();
  },
  camel(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    ctx.strokeStyle = shade(p.c, 0.85);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 8);
    ctx.lineTo(-26, 38);
    ctx.moveTo(-12, 10);
    ctx.lineTo(-10, 38);
    ctx.moveTo(18, 10);
    ctx.lineTo(20, 38);
    ctx.moveTo(30, 8);
    ctx.lineTo(34, 38);
    ctx.stroke();
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, -2, 40, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, -12, -20, 14, p.c);
    circle(ctx, 12, -21, 13, shade(p.c, 0.94));
    rect(ctx, -16, -34, 30, 12, '#c94f6d');
    ctx.strokeStyle = p.c;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(34, -10);
    ctx.quadraticCurveTo(50, -26, 52, -40);
    ctx.stroke();
    circle(ctx, 56, -42, 8.5, p.c);
    circle(ctx, 59, -44, 2, '#2a1c10');
    ctx.restore();
  },
  cactus(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.roundRect(-9, -46, 18, 82, 9);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-30, -26, 13, 34, 6);
    ctx.roundRect(-30, -4, 24, 12, 6);
    ctx.roundRect(18, -34, 13, 38, 6);
    ctx.roundRect(6, -10, 25, 12, 6);
    ctx.fill();
    circle(ctx, 0, -50, 6, '#ff9ac4');
    ctx.restore();
  },
  lamp(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    const glow = ctx.createRadialGradient(0, -24, 2, 0, -24, 34);
    glow.addColorStop(0, 'rgba(255,220,130,0.75)');
    glow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -24, 34, 0, Math.PI * 2);
    ctx.fill();
    rect(ctx, -2.5, -16, 5, 46, '#2e2a3a');
    rect(ctx, -9, -36, 18, 22, '#2e2a3a');
    rect(ctx, -6, -33, 12, 16, p.c);
    tri(ctx, -12, -36, 0, -46, 12, -36, '#2e2a3a');
    ctx.restore();
  },
  owl(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 4, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    tri(ctx, -15, -14, -19, -28, -5, -18, shade(p.c, 0.8));
    tri(ctx, 15, -14, 19, -28, 5, -18, shade(p.c, 0.8));
    circle(ctx, -7, -8, 7.5, '#f7efdc');
    circle(ctx, 7, -8, 7.5, '#f7efdc');
    circle(ctx, -6, -8, 3.4, '#221a12');
    circle(ctx, 8, -8, 3.4, '#221a12');
    tri(ctx, -3.5, -1, 3.5, -1, 0, 4.5, '#e8a13a');
    ctx.fillStyle = shade(p.c, 0.82);
    ctx.beginPath();
    ctx.ellipse(0, 13, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  cat(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    ctx.strokeStyle = p.c;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.quadraticCurveTo(-32, 2, -28, -18);
    ctx.stroke();
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 6, 21, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, 19, -6, 11.5, p.c);
    tri(ctx, 10, -14, 12, -26, 19, -16, p.c);
    tri(ctx, 21, -16, 28, -26, 29, -13, p.c);
    circle(ctx, 22, -7, 2, '#ffd97a');
    rect(ctx, -14, 14, 6, 13, p.c);
    rect(ctx, 10, 14, 6, 13, p.c);
    ctx.restore();
  },
  fox(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    ctx.fillStyle = shade(p.c, 0.9);
    ctx.beginPath();
    ctx.ellipse(-27, 2, 17, 9, 0.65, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, -40, 12, 6, '#f7efdc');
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, 23, -8, 12, p.c);
    tri(ctx, 14, -16, 15, -30, 22, -18, p.c);
    tri(ctx, 25, -18, 33, -30, 34, -15, p.c);
    tri(ctx, 30, -6, 44, -1, 30, 4, '#f7efdc');
    circle(ctx, 43, -1, 2.6, '#221a12');
    circle(ctx, 26, -10, 2.2, '#221a12');
    rect(ctx, -16, 13, 6, 15, shade(p.c, 0.8));
    rect(ctx, 12, 13, 6, 15, shade(p.c, 0.8));
    ctx.restore();
  },
  snowman(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    circle(ctx, 0, 16, 21, p.c);
    circle(ctx, 0, -14, 15, p.c);
    rect(ctx, -13, -38, 26, 6, '#2e2a3a');
    rect(ctx, -9, -54, 18, 17, '#2e2a3a');
    circle(ctx, -5, -17, 2.2, '#221a12');
    circle(ctx, 5, -17, 2.2, '#221a12');
    tri(ctx, 0, -13, 13, -10, 0, -8, '#e87a3a');
    rect(ctx, -12, -3, 24, 7, '#c94f6d');
    circle(ctx, 0, 12, 2.6, '#2e2a3a');
    circle(ctx, 0, 22, 2.6, '#2e2a3a');
    ctx.restore();
  },
  kite(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s * (p.flip ? -1 : 1), p.s);
    ctx.strokeStyle = 'rgba(40,40,60,0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.quadraticCurveTo(-14, 58, -4, 92);
    ctx.stroke();
    tri(ctx, 0, -30, 22, 0, 0, 28, p.c);
    tri(ctx, 0, -30, -22, 0, 0, 28, shade(p.c, 0.72));
    circle(ctx, -8, 52, 4, '#ffd97a');
    circle(ctx, -11, 72, 4, '#3fa7a0');
    ctx.restore();
  },
  banner(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -2, -30, 4, 62, '#4a3423');
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.moveTo(2, -30);
    ctx.lineTo(40, -22);
    ctx.lineTo(2, -12);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 13, -21.5, 4.6, 'rgba(255,255,255,0.9)');
    ctx.restore();
  },
  crate(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -19, -19, 38, 38, p.c);
    ctx.strokeStyle = shade(p.c, 0.62);
    ctx.lineWidth = 3.4;
    ctx.strokeRect(-19, -19, 38, 38);
    ctx.beginPath();
    ctx.moveTo(-19, -19);
    ctx.lineTo(19, 19);
    ctx.moveTo(19, -19);
    ctx.lineTo(-19, 19);
    ctx.stroke();
    ctx.restore();
  },
  barrel(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(p.c, 0.6);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.lineTo(16, -11);
    ctx.moveTo(-17, 9);
    ctx.lineTo(17, 9);
    ctx.stroke();
    ctx.restore();
  },
  jar(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    rect(ctx, -8, -20, 16, 8, shade(p.c, 0.75));
    ctx.strokeStyle = 'rgba(255,240,210,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-13, -2);
    ctx.quadraticCurveTo(0, 6, 13, -2);
    ctx.stroke();
    ctx.restore();
  },
  crystal(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.globalAlpha = 0.92;
    tri(ctx, -14, 26, 0, -38, 15, 26, p.c);
    tri(ctx, 0, -38, 15, 26, 2, 26, shade(p.c, 0.72));
    tri(ctx, -24, 26, -16, -8, -6, 26, shade(p.c, 1.15));
    ctx.restore();
  },
  rock(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.moveTo(-26, 14);
    ctx.lineTo(-14, -12);
    ctx.lineTo(6, -19);
    ctx.lineTo(25, -4);
    ctx.lineTo(28, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.lineTo(6, -19);
    ctx.lineTo(10, -2);
    ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  plant(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.strokeStyle = p.c;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    for (const dx of [-12, -5, 2, 10]) {
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(dx, -4, dx * 1.5, -18 - Math.abs(dx));
      ctx.stroke();
    }
    circle(ctx, 0, -22, 4.4, '#ffd97a');
    ctx.restore();
  },
  signpost(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    rect(ctx, -3, -30, 6, 58, '#5c4630');
    rect(ctx, -4, -30, 36, 12, p.c);
    tri(ctx, 32, -30, 42, -24, 32, -18, p.c);
    rect(ctx, -30, -14, 30, 11, shade(p.c, 0.85));
    tri(ctx, -30, -14, -39, -8.5, -30, -3, shade(p.c, 0.85));
    ctx.restore();
  },
};

export function resolveProp(p, side) {
  // side 0 = the filed plate, side 1 = the copied plate with alts applied.
  if (!p.alt) return p;
  if (side === 0) return p.alt.onlyRight ? null : p;
  if (p.alt.hide) return null;
  const q = Object.assign({}, p);
  if (p.alt.c) q.c = p.alt.c;
  if (p.alt.dx) q.x += p.alt.dx;
  if (p.alt.dy) q.y += p.alt.dy;
  if (p.alt.s) q.s = p.alt.s;
  if (p.alt.flip) q.flip = !q.flip;
  return q;
}

export function paintPlate(ctx, plate, side) {
  paintBackdrop(ctx, plate);
  const ordered = plate.props.slice().sort((a, b) => a.y - b.y);
  for (const p of ordered) {
    const q = resolveProp(p, side);
    if (!q) continue;
    const painter = PAINTERS[q.kind];
    if (painter) painter(ctx, q);
  }
}
