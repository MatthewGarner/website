import type { BookArt } from '../lib/book-art';

/** One moment of a cover. Drawings use a 200 × 300 page whatever size it appears. */
export interface Moment {
  g: CanvasRenderingContext2D;
  /** Seconds on this cover's own clock. */
  t: number;
  /** Where the reader is looking, from -1 to 1 on each axis. */
  x: number;
  y: number;
  /** How closely they are looking: 0 at rest, 1 under the pointer. */
  near: number;
}
export const PAGE = { width: 200, height: 300 };

const TAU = Math.PI * 2;
const { sin, cos, sqrt, abs, max, min } = Math;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** Evenly scattered, repeatable values from 0 to 1, so a cover always looks like itself. */
const scatter = (index: number, seed = .618034) => (index * seed) % 1;
const wrap = (value: number, size: number) => ((value % size) + size) % size;

function ground(g: CanvasRenderingContext2D, ...stops: string[]) {
  const fill = g.createLinearGradient(0, 0, 0, PAGE.height);
  stops.forEach((colour, index) => fill.addColorStop(index / (stops.length - 1), colour));
  g.fillStyle = fill;
  g.fillRect(0, 0, PAGE.width, PAGE.height);
}
function dot(g: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) {
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, max(0, radius), 0, TAU);
  g.fill();
}
function oval(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, colour: string, turn = 0) {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fill();
}
function shape(g: CanvasRenderingContext2D, colour: string | CanvasGradient, path: string) {
  g.fillStyle = colour;
  g.fill(new Path2D(path));
}
function glow(g: CanvasRenderingContext2D, x: number, y: number, radius: number, rgb: string, strength: number) {
  const fill = g.createRadialGradient(x, y, 0, x, y, radius);
  fill.addColorStop(0, `rgba(${rgb},${strength})`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** The ring gate, with the slow zone's other gates turning inside it. */
function expanse({ g, t, x, y, near }: Moment) {
  ground(g, '#0f1024', '#1e173d', '#43265f');
  for (let i = 0; i < 70; i++) {
    const depth = (scatter(i, .37) + t * .035) % 1;
    const angle = i * 2.4;
    dot(g, 100 + cos(angle) * depth * 190 - x * depth * 8, 176 + sin(angle) * depth * 230 - y * depth * 8, depth * 1.15, `rgba(255,248,226,${depth})`);
  }
  const cx = 100 + x * 2, cy = 176 + y * 2, radius = 67;
  glow(g, cx, cy, 108, '96,190,255', .5 + near * .2);
  g.save();
  g.beginPath();
  g.arc(cx, cy, radius, 0, TAU);
  g.clip();
  g.fillStyle = '#070812';
  g.fillRect(0, 90, 200, 180);
  glow(g, cx - x * 14, cy - 14 - y * 14, 58, '120,92,190', .55);
  // Gates sit on a slowly turning sphere; nearer ones are larger and brighter.
  for (let i = 0; i < 64; i++) {
    const height = 1 - 2 * (i + .5) / 64;
    const across = sqrt(1 - height * height);
    const angle = i * 2.39996 + t * .12;
    const depth = (sin(angle) * across + 1) / 2;
    const gx = cx + cos(angle) * across * 60 - x * depth * 12;
    const gy = cy + height * 60 - y * depth * 12;
    g.strokeStyle = i % 9 ? `rgba(156,220,255,${.2 + depth * .7})` : `rgba(255,178,122,${.35 + depth * .65})`;
    g.lineWidth = .5 + depth * .5;
    g.beginPath();
    g.ellipse(gx, gy, (1.1 + depth * 2.1) * (.45 + .55 * abs(cos(angle))), 1.1 + depth * 2.1, 0, 0, TAU);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = 'rgba(120,214,255,.35)';
  g.lineWidth = 9;
  g.beginPath(); g.arc(cx, cy, radius, 0, TAU); g.stroke();
  g.strokeStyle = '#c9f1ff';
  g.lineWidth = 4.4;
  g.stroke();
  // Unearthly, slightly uneven plating.
  g.strokeStyle = '#1b1838';
  g.lineWidth = 2.2;
  for (let i = 0; i < 30; i++) {
    const angle = i / 30 * TAU + t * .05;
    g.beginPath(); g.arc(cx, cy, radius, angle, angle + .05 + .07 * scatter(i, .7548)); g.stroke();
  }
  const scale = mix(1, .6, near);
  g.save();
  g.translate(cx + sin(t * .5) * 9 + x * 10, mix(222, 194, near) + cos(t * .4) * 3 + y * 5);
  g.scale(scale, scale);
  g.rotate(sin(t * .5 + 1.4) * .08 + x * .1);
  glow(g, 0, 19, 24, '255,160,100', .55);
  const plume = 34 + sin(t * 21) * 3 + near * 12;
  shape(g, '#ff8a55', `M-4 11Q-5 20 0 ${plume}Q5 20 4 11Z`);
  shape(g, '#fff0cf', `M-2 11Q-2 17 0 ${plume * .68}Q2 17 2 11Z`);
  shape(g, '#a79fb9', 'M-8.5 11L-7 1L-3-3L3-3L7 1L8.5 11Z');
  shape(g, '#f4f0e6', 'M-5 11L-4-7L0-16L4-7L5 11Z');
  shape(g, '#cfc8d8', 'M0-16L4-7L5 11L0 11Z');
  shape(g, '#e8623a', 'M-4.5 2L4.6 2L4.75 5L-4.65 5Z');
  g.restore();
}

/** From one small world at the galaxy's edge, the Foundation spreads star by star. */
const stars = Array.from({ length: 560 }, (_, i) => {
  const distance = sqrt((i + .5) / 560);
  const arm = (i % 2) * Math.PI;
  return {
    distance, angle: arm + distance * 5.2 + sin(i * 12.9) * .42 * (1.15 - distance * .5),
    size: .65 + scatter(i, .7548) * 1.05, lift: scatter(i, .41),
  };
});
function foundation({ g, t, x, y, near }: Moment) {
  ground(g, '#ee6839', '#f3813f', '#f8a950');
  const cx = 100, cy = 178, turn = -t * .06, lean = -.35 + x * .08, flat = .6 - y * .1;
  const place = (distance: number, angle: number, lift = 0) => {
    const px = cos(angle + turn) * distance * 94, py = sin(angle + turn) * distance * 94 * flat;
    return [cx + px * cos(lean) - py * sin(lean) + x * lift * 5, cy + px * sin(lean) + py * cos(lean) + y * lift * 5] as const;
  };
  glow(g, cx, cy, 96, '255,226,160', .5);
  g.strokeStyle = '#4a2140';
  for (let i = 0; i < 4; i++) {
    g.globalAlpha = .16 + near * .14;
    g.lineWidth = .7;
    g.setLineDash(i % 2 ? [1.5, 3.5] : []);
    g.beginPath(); g.ellipse(cx, cy, 34 + i * 20, (34 + i * 20) * flat, lean, 0, TAU); g.stroke();
  }
  g.setLineDash([]);
  g.globalAlpha = 1;
  const home = { distance: .93, angle: .93 * 5.2 };
  const hx = cos(home.angle) * home.distance, hy = sin(home.angle) * home.distance;
  // The long plan plays out, holds, then begins again.
  const age = wrap(t + 13, 40);
  const reach = age < 30 ? 1.95 * (age / 30) ** 1.5 : 1.95 * (1 - (age - 30) / 10) ** 2;
  for (const star of stars) {
    const [px, py] = place(star.distance, star.angle, star.lift);
    const away = Math.hypot(cos(star.angle) * star.distance - hx, sin(star.angle) * star.distance - hy);
    const joined = away < reach;
    const edge = max(0, 1 - abs(away - reach) * 9);
    const size = star.size + edge * 1.1 + (joined ? .15 : 0);
    dot(g, px, py, size, joined ? '#4a1d42' : '#fff3da');
  }
  glow(g, cx, cy, 24, '255,248,226', .95);
  oval(g, cx, cy, 10, 7.5, '#fff8e2', lean);
  const [tx, ty] = place(home.distance, home.angle, 1);
  dot(g, tx, ty, 3.6, '#4a1d42');
  dot(g, tx, ty, 1.5, '#fff8e2');
  const pulse = (t * .4) % 1;
  g.strokeStyle = `rgba(74,29,66,${(1 - pulse) * .8})`;
  g.lineWidth = 1;
  g.beginPath(); g.arc(tx, ty, 4 + pulse * 13, 0, TAU); g.stroke();
}

/** A sperm whale and a bowl of petunias, briefly. */
function hitchhiker({ g, t, x, y, near }: Moment) {
  ground(g, '#d9ee7c', '#c0e596', '#9fd8c8');
  const cloud = (i: number, front: boolean) => {
    const speed = front ? 46 : 22, scale = front ? 1.25 : .7;
    const cy = 350 - wrap(scatter(i, .381) * 400 + t * speed, 400);
    const cx = scatter(i, .4301) * 220 - 10 - x * (front ? 9 : 3);
    g.globalAlpha = front ? .92 : .6;
    g.fillStyle = '#fffbe6';
    g.beginPath();
    for (const [dx, dy, r] of [[-17, 2, 9], [-5, -4, 13], [10, -1, 10], [21, 3, 6]]) {
      g.moveTo(cx + (dx + r) * scale, cy + dy * scale);
      g.ellipse(cx + dx * scale, cy + dy * scale, r * scale * 1.15, r * scale * .72, 0, 0, TAU);
    }
    g.fill();
    g.globalAlpha = 1;
  };
  for (let i = 1; i < 7; i++) cloud(i, false);
  g.strokeStyle = 'rgba(255,251,230,.75)';
  g.lineWidth = 1.1;
  g.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const lx = scatter(i + 1) * 200, ly = 330 - wrap(scatter(i, .7548) * 360 + t * 150, 360);
    g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, ly + 16 + scatter(i, .3) * 14); g.stroke();
  }
  const flap = sin(t * 4.2);
  g.save();
  g.translate(106 + x * 5, 172 + sin(t * 1.3) * 4 + y * 4);
  g.rotate(.46 + sin(t * .8) * .06 + x * .05);
  g.save();
  g.translate(-52, 1);
  g.rotate(flap * .14);
  shape(g, '#4d386b', 'M8-9Q-14-8-25-29Q-8-31-3-14Q-14-6-31 9Q-12 16 9 9Z');
  g.restore();
  shape(g, '#594278', 'M-62 0C-44-32 6-43 44-34C66-28 72-12 69 3C64 25 28 32 0 27C-26 22-46 10-62 0Z');
  shape(g, '#e4dbee', 'M68 7C62 26 28 33 0 27.500C-14 25-26 20-36 14.500C-6 20 34 21 68 7Z');
  g.strokeStyle = 'rgba(89,66,120,.4)';
  g.lineWidth = .9;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-14 + i * 5, 21 + i * 1.3); g.quadraticCurveTo(14 + i * 3, 25 + i, 44 + i * 2, 19 + i * 1.2); g.stroke(); }
  g.strokeStyle = '#3d2b57';
  g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(69, 6); g.quadraticCurveTo(54, 13, 40, 9); g.stroke();
  oval(g, 38, -31, 13, 3, 'rgba(255,255,255,.16)', .12);
  dot(g, 40, -3, 5.2, '#fffbe6');
  dot(g, 40.6 + x * 1.9, -2.6 + y * 1.9, 2.8, '#24212c');
  dot(g, 41.6 + x * 1.9, -3.7 + y * 1.9, .85, '#fffbe6');
  g.save();
  g.translate(12, 15);
  g.rotate(.3 + flap * (.22 + near * .2));
  shape(g, '#46325f', 'M-7-3C-16 12-15 25-6 34C4 26 9 10 7-2Z');
  g.restore();
  g.restore();

  g.save();
  g.translate(42 - x * 7, 236 + cos(t * 1.1) * 5 + y * 6);
  g.rotate(-.22 + sin(t) * .12 + near * sin(t * 3) * .1);
  g.lineWidth = 1.8;
  g.strokeStyle = '#4e7a45';
  for (const dx of [-10, 0, 10]) { g.beginPath(); g.moveTo(dx * .3, 2); g.quadraticCurveTo(dx * .5, -8, dx, dx ? -11 : -18); g.stroke(); }
  oval(g, -9, -2, 6, 2.5, '#5f9152', .5);
  oval(g, 9, -2, 6, 2.5, '#5f9152', -.5);
  for (const [px, py, colour] of [[-11, -12, '#c94f7c'], [11, -12, '#a8407a'], [0, -20, '#e0709a']] as const) {
    for (let i = 0; i < 5; i++) dot(g, px + cos(i * TAU / 5 + .3) * 4, py + sin(i * TAU / 5 + .3) * 4, 3.5, colour);
    dot(g, px, py, 2, '#fff3a0');
  }
  shape(g, '#e8623a', 'M-12 3L12 3L8.5 21L-8.5 21Z');
  shape(g, '#c94c2b', 'M3 3L12 3L8.5 21L2 21Z');
  shape(g, '#f27a50', 'M-14 0L14 0L13 6L-13 6Z');
  g.restore();
  for (let i = 1; i < 4; i++) cloud(i * 3 + 1, true);
}

/** Luthadel under ash and mist, and somebody pushing off its spires. */
function mistborn({ g, t, x, y, near }: Moment) {
  ground(g, '#3d1f2f', '#7c3a40', '#bd5c4b');
  const sx = 134 - x * 2, sy = 118 - y * 2;
  glow(g, sx, sy, 84, '255,130,80', .5);
  dot(g, sx, sy, 37, '#e8623a');
  dot(g, sx, sy, 30, '#f58a55');
  const spire = (px: number, top: number, half: number, colour: string, shift: number, windows = false) => {
    const cx = px - x * shift, up = top - y * shift * .5;
    shape(g, colour, `M${cx} ${up}L${cx + 1.2} ${up + 16}L${cx + half * .42} ${up + 34}L${cx + half * .42} ${up + 46}L${cx + half * .72} ${up + 54}L${cx + half * .72} ${up + 78}L${cx + half} ${up + 88}V310H${cx - half}V${up + 88}L${cx - half * .72} ${up + 78}V${up + 54}L${cx - half * .42} ${up + 46}V${up + 34}L${cx - 1.2} ${up + 16}Z`);
    if (windows) for (let i = 0; i < 3; i++) {
      g.fillStyle = `rgba(255,190,110,${.35 + .45 * scatter(i + px, .37)})`;
      g.fillRect(cx - 1 + (i - 1) * half * .3, up + 62 + i * 13, 2, 5);
    }
  };
  for (const [px, top, half] of [[14, 150, 17], [52, 128, 14], [98, 142, 18], [150, 134, 15], [189, 146, 18]]) spire(px, top, half, '#8a4147', 2);
  oval(g, 90 + sin(t * .16) * 24, 238, 130, 16, 'rgba(236,190,180,.16)');
  for (const [px, top, half] of [[32, 176, 16], [76, 190, 14], [124, 180, 17], [172, 170, 17]]) spire(px, top, half, '#592a38', 5, true);
  const metals = [[2, 196], [52, 212], [146, 206], [193, 190]];
  for (const [px, top] of metals) spire(px, top, 21, '#2c1522', 9, true);

  const px = 92 + sin(t * .55) * 14 + x * 7, py = 158 + cos(t * 1.1) * 7 + y * 6 - near * 8;
  // Allomancy: lines run to every anchor, and the pushed ones flare.
  for (const [i, [mx, top]] of metals.entries()) {
    const flare = .3 + .3 * max(0, sin(t * 1.8 + i * 2.1)) + near * .35;
    const line = g.createLinearGradient(px, py, mx - x * 9, top);
    line.addColorStop(0, `rgba(143,220,255,${min(1, flare * 1.3)})`);
    line.addColorStop(1, `rgba(143,220,255,${flare * .55})`);
    g.strokeStyle = line;
    g.lineWidth = .8 + near * .5;
    g.beginPath(); g.moveTo(px, py); g.lineTo(mx - x * 9, top - y * 4.5); g.stroke();
    dot(g, mx - x * 9, top - y * 4.5, 1.4 + near * .6, `rgba(190,236,255,${min(1, flare + .25)})`);
  }
  g.save();
  g.translate(px, py);
  g.rotate(.22 + cos(t * .55) * .12);
  g.scale(1.15, 1.15);
  const dark = '#160b14';
  // The cloak is all ribbons, streaming up and behind.
  for (let i = 0; i < 9; i++) {
    const wave = sin(t * 2.6 + i * .8) * 4;
    const ex = -40 + i * 2.3 + wave * .5, ey = -20 + i * 6.4 + wave;
    shape(g, i % 3 === 1 ? '#2b1724' : dark, `M1-8Q${-14 + i} ${-14 + i * 3.2 + wave * .5} ${ex} ${ey}Q${-13 + i} ${-7 + i * 3.9 + wave * .4} ${-2 + i * .3} ${1 + i * .8}Z`);
  }
  shape(g, dark, 'M-5-9Q0-13 5-8L5 7Q0 11-5 8Z');
  g.strokeStyle = dark;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 4;
  g.stroke(new Path2D('M2 7L10 13L6 23M-2 7L-4 17L-12 25'));
  g.lineWidth = 3;
  g.stroke(new Path2D('M4-6L12-1L19-6M-3-6L-7 3L-3 10'));
  dot(g, 2, -14, 4.7, dark);
  shape(g, dark, 'M-3-13Q-1-22 6-18L5-10Z');
  g.restore();

  for (let i = 0; i < 6; i++) oval(g, 100 + sin(t * .22 + i * 2) * 60 - x * (6 + i * 2), 246 + i * 11, 115, 10 + i * 1.5, `rgba(238,214,218,${.13 - near * .04})`);
  for (let i = 0; i < 54; i++) {
    const depth = .4 + scatter(i, .41) * .9;
    g.fillStyle = i % 5 ? 'rgba(30,16,24,.75)' : 'rgba(250,226,214,.6)';
    g.beginPath();
    g.ellipse(wrap(scatter(i) * 200 + sin(t * .6 + i) * 6 - x * depth * 10, 200), wrap(scatter(i, .7548) * 300 + t * 13 * depth, 300), depth * 1.35, depth * .8, t * .7 + i, 0, TAU);
    g.fill();
  }
}

/** A stout man under a streetlamp, waiting; and somebody watching him wait. */
function smiley({ g, t, x, near }: Moment) {
  ground(g, '#142227', '#2c454a', '#55736d');
  glow(g, 122, 150, 130, '244,207,115', .16);
  const far = -x * 2;
  g.fillStyle = '#263c41';
  for (const [left, top, width] of [[54, 146, 26], [78, 130, 30], [106, 152, 24], [128, 138, 30]]) {
    g.fillRect(left + far, top, width, 130);
    g.fillRect(left + far + 5, top - 9, 5, 10);
  }
  const block = (left: number, top: number, width: number, columns: number, rows: number, shift: number, lit: (i: number) => number) => {
    const bx = left - x * shift;
    g.fillStyle = '#101c20';
    g.fillRect(bx, top, width, 200);
    g.fillRect(bx - 3, top, width + 6, 4);
    const step = (width - 12) / columns;
    for (let i = 0; i < columns * rows; i++) {
      const wx = bx + 8 + (i % columns) * step, wy = top + 15 + Math.floor(i / columns) * 28, ww = step - 6;
      g.fillStyle = '#20343a';
      g.fillRect(wx, wy, ww, 17);
      const light = lit(i);
      if (light > 0) {
        g.globalAlpha = min(1, light);
        g.fillStyle = '#f4cf73';
        g.fillRect(wx, wy, ww, 17);
        // The watcher comes to the window while you are looking.
        if (light > 1) {
          g.save(); g.beginPath(); g.rect(wx, wy, ww, 17); g.clip();
          const lean = (2 - light) * 11;
          dot(g, wx + ww / 2 + lean, wy + 8, 2.7, '#17262b');
          oval(g, wx + ww / 2 + lean, wy + 17, 5, 6, '#17262b');
          g.restore();
        }
        g.globalAlpha = 1;
      }
      g.fillStyle = '#101c20';
      g.fillRect(wx + ww / 2 - .5, wy, 1, 17);
      g.fillRect(wx, wy + 8, ww, 1);
    }
  };
  const flick = max(0, min(1, sin(t * .35) * 6));
  block(-8, 104, 72, 3, 5, 5, i => i === 4 ? 1 : i === 9 ? flick : 0);
  block(148, 80, 66, 3, 6, 5, i => i === 7 ? 1 + near : i === 12 ? 1 - flick : 0);
  g.fillStyle = '#1c2e32';
  g.fillRect(0, 254, 200, 46);
  g.fillStyle = '#2b4247';
  g.fillRect(0, 254, 200, 2);

  const lamp = 126 - x * 1.5, top = 128;
  const flicker = .94 + .06 * sin(t * 9) * sin(t * 2.3);
  const beam = g.createLinearGradient(0, top, 0, 264);
  beam.addColorStop(0, `rgba(255,224,140,${.62 * flicker})`);
  beam.addColorStop(1, `rgba(255,224,140,${.1 * flicker})`);
  shape(g, beam, `M${lamp - 6} ${top}H${lamp + 6}L${lamp + 50} 264H${lamp - 66}Z`);
  oval(g, lamp - 8, 264, 60, 8, `rgba(255,224,140,${.3 * flicker})`);
  shape(g, '#0c1518', `M${lamp - 1.5} ${top + 2}H${lamp + 1.5}L${lamp + 2.2} 262H${lamp - 2.2}ZM${lamp - 5} 256H${lamp + 5}V264H${lamp - 5}ZM${lamp - 9} ${top - 6}L${lamp} ${top - 14}L${lamp + 9} ${top - 6}Z`);
  glow(g, lamp, top, 30, '255,232,160', .75 * flicker);
  oval(g, lamp, top, 6, 6.5, '#fff0c0');

  const breath = sin(t * 1.2) * .5;
  g.save();
  g.translate(84 + x * 2.5, 264);
  oval(g, -12, 1, 32, 3.5, 'rgba(8,14,16,.55)');
  const coat = '#0c1518';
  shape(g, coat, 'M-13-4H-3V2H-15ZM3-4H13L15 2H3Z');
  shape(g, coat, `M-18-3Q-24-34-17-${49 + breath}Q-12-${58 + breath} 0-${58 + breath}Q12-${58 + breath} 17-${49 + breath}Q24-34 18-3Z`);
  // The lamp catches the shoulder and sleeve nearest it.
  g.strokeStyle = 'rgba(255,224,140,.65)';
  g.lineWidth = 1.2;
  g.stroke(new Path2D(`M8-${57.5 + breath}Q14-55 17-49Q23.5-34 18-4`));
  g.strokeStyle = 'rgba(255,224,140,.18)';
  g.stroke(new Path2D('M1-46V-5M9-40Q12-28 8-22'));
  g.translate(1 + x * 1.2, -breath);
  dot(g, 0, -64, 9, '#c79d78');
  shape(g, '#a17a5e', 'M-9-64A9 9 0 0 0 0-55Q-5-60-4-70Z');
  shape(g, coat, 'M-13-54Q-9-61-6-57Q0-52 7-57Q10-61 13-54L8-48H-8Z');
  shape(g, coat, 'M-15-68Q0-73 16-68Q17-66 15-65.500Q0-69-14-65.500Q-16-66-15-68ZM-9-69L-8-79Q-4-82 0-79.500Q5-82 8.5-79L9-69Z');
  g.fillStyle = '#4c3b33';
  g.fillRect(-9, -72, 18, 2.5);
  const glint = .55 + .45 * max(0, sin(t * .9)) ** 6 + near * .3;
  for (const dx of [-2, 5]) {
    dot(g, dx, -63.5, 3.2, `rgba(255,240,192,${min(1, glint)})`);
    g.strokeStyle = coat;
    g.lineWidth = 1;
    g.beginPath(); g.arc(dx, -63.5, 3.2, 0, TAU); g.stroke();
  }
  g.restore();

  for (let i = 0; i < 9; i++) {
    const life = (t * .8 + scatter(i, .41)) % 1;
    g.strokeStyle = `rgba(214,232,228,${(1 - life) * .4})`;
    g.lineWidth = .7;
    g.beginPath(); g.ellipse(scatter(i + 1) * 200, 270 + scatter(i, .7548) * 9, life * 9, life * 2.2, 0, 0, TAU); g.stroke();
  }
  g.lineCap = 'round';
  for (let i = 0; i < 80; i++) {
    const depth = .5 + scatter(i, .41) * .8;
    const rx = wrap(scatter(i) * 230 - x * depth * 12, 230), ry = wrap(scatter(i, .7548) * 330 + t * 230 * depth, 330) - 15;
    g.strokeStyle = `rgba(214,232,228,${.14 + depth * .2})`;
    g.lineWidth = depth * .85;
    g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 2.6 * depth, ry + 12 * depth); g.stroke();
  }
}

export const drawings: Record<BookArt, (moment: Moment) => void> = { expanse, foundation, hitchhiker, mistborn, smiley };
