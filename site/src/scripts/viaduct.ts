// The land is drawn once for each width, theme and season. The train is drawn once too, then only moved.
import { seasonOf, type Season } from './lakeside/hour';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
// The stone stays the same all year; the land around it follows the reader's calendar, by day and by night.
const STONE = {
  day: { stone: '#8d7ba6', lit: '#a797bd', shade: '#6b5789', glass: '#3b2f55', trunk: '#4a3352', snow: '#ffffff', shine: '#ffffff55' },
  night: { stone: '#4d4468', lit: '#5f5480', shade: '#282139', glass: '#ffd873', trunk: '#171325', snow: '#a9a3c4', shine: '#ffffff18' },
};
const LAND: Record<Season, Record<'day' | 'night', { far: string; mid: string; near: string; tree: string; falling?: string }>> = {
  Spring: { day: { far: '#dfe3c4', mid: '#b5cc92', near: '#5d8753', tree: '#f0a3b8', falling: '#f0a3b8' }, night: { far: '#3a3a50', mid: '#2f3a44', near: '#1a2a2b', tree: '#8a5f80', falling: '#c78aa6' } },
  Summer: { day: { far: '#d3c8ea', mid: '#94b87a', near: '#3f6b4c', tree: '#2c5344' }, night: { far: '#383350', mid: '#28373f', near: '#152524', tree: '#0f1c1d' } },
  Autumn: { day: { far: '#ecd0b4', mid: '#dd9a5f', near: '#8f4f36', tree: '#d8692f', falling: '#d8692f' }, night: { far: '#43344c', mid: '#4a3340', near: '#2b1b25', tree: '#7a4030', falling: '#b8643a' } },
  Winter: { day: { far: '#e6e3f1', mid: '#cfc9e2', near: '#f6f4fb', tree: '#3d3a5c', falling: '#a79fc4' }, night: { far: '#4a4565', mid: '#565174', near: '#8580a4', tree: '#1f1b33', falling: '#ffffff' } },
};
const BULBS = ['#ff5a4a', '#ffd23f', '#7be08a', '#7cc7ff'];
type Palette = typeof STONE.day & typeof LAND.Spring.day;
interface Look { night: boolean; season: Season; festive: boolean; colours: Palette }
function lookNow(): Look {
  const today = new Date(), season = seasonOf(today), night = document.documentElement.dataset.theme === 'dark', hour = night ? 'night' : 'day';
  // The train wears lights for the last two weeks of the year.
  return { night, season, festive: today.getMonth() === 11 && today.getDate() >= 18, colours: { ...STONE[hour], ...LAND[season][hour] } };
}

const viaduct = document.querySelector<HTMLElement>('[data-viaduct]')!;
const land = viaduct.querySelector<HTMLCanvasElement>('[data-viaduct-land]')!;
const train = viaduct.querySelector<HTMLCanvasElement>('[data-viaduct-train]')!;
const air = viaduct.querySelector<HTMLCanvasElement>('[data-viaduct-air]')!;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
/** Coach length and height, and the beam of the headlamp, in units of a 240-high scene. */
const COACH = 71, COACHES = 3, TALL = 26, BEAM = 90, LONG = COACH * COACHES + BEAM;

let width = 0, unit = 1, drawn = '';
let crossing: Animation | undefined;
let homeward = false;

function pen(canvas: HTMLCanvasElement, wide: number, high: number, sharpest = 2): Pen {
  const ratio = Math.min(sharpest, devicePixelRatio || 1);
  canvas.width = Math.round(wide * ratio);
  canvas.height = Math.round(high * ratio);
  const g = canvas.getContext('2d')!;
  g.scale(ratio, ratio);
  return g;
}

function drawLand({ night, season, colours }: Look, height: number) {
  const g = pen(land, width, height), u = unit, deck = height * .5;
  const hills = (colour: string, base: number, rise: number, length: number, shift: number) => {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(0, height);
    for (let x = 0; x <= width + 6; x += 6) {
      const along = x / u;
      g.lineTo(x, (base - rise * Math.sin(along / length + shift) - rise * .4 * Math.sin(along / (length * .37) + shift * 3)) * u);
    }
    g.lineTo(width, height);
    g.fill();
  };
  if (night) for (let i = 0; i < width / 14; i++) {
    g.fillStyle = `rgba(255,250,235,${.25 + (i % 5) * .12})`;
    g.beginPath();
    g.arc((i * 379.3) % width, (i * 53.7) % deck, .6 + (i % 3) * .35, 0, TAU);
    g.fill();
  }
  hills(colours.far, 92, 34, 170, 1.1);
  hills(colours.mid, 142, 20, 120, 3.6);

  const span = 74 * u, pier = 13 * u, open = span - pier, top = deck + 9 * u;
  const arches = Math.ceil(width / span) + 1, start = (width - arches * span) / 2;
  g.fillStyle = colours.stone;
  g.beginPath();
  g.rect(0, deck, width, height - deck);
  for (let i = 0; i < arches; i++) {
    const x = start + i * span + pier / 2;
    g.moveTo(x, height);
    g.lineTo(x, top + open / 2);
    g.arc(x + open / 2, top + open / 2, open / 2, Math.PI, 0);
    g.lineTo(x + open, height);
    g.closePath();
  }
  g.fill('evenodd');
  for (let i = 0; i <= arches; i++) {
    const x = start + i * span - pier / 2, spring = top + span * .42;
    g.fillStyle = colours.shade;
    g.fillRect(x + pier * .68, spring, pier * .32, height);
    g.fillStyle = colours.lit;
    g.fillRect(x - pier * .12, spring - 3 * u, pier * 1.24, 3 * u);
  }
  g.fillStyle = colours.lit;
  g.fillRect(0, deck - 2 * u, width, 4 * u);
  g.fillStyle = colours.shade;
  g.fillRect(0, deck + 5 * u, width, 1.6 * u);
  if (season === 'Winter') {
    g.fillStyle = colours.snow;
    g.fillRect(0, deck - 3.4 * u, width, 3 * u);
    for (let i = 0; i <= arches; i++) g.fillRect(start + i * span - pier * .62, top + span * .42 - 4.6 * u, pier * 1.24, 2.2 * u);
  }

  hills(colours.near, 216, 11, 210, .4);
  for (let i = 0; i < width / 60; i++) {
    const x = (i * 211 + 40) % width, tall = (16 + (i * 37) % 24) * u, foot = height * .955;
    if (season === 'Spring' || season === 'Autumn') broadleaf(g, x, foot, tall, colours);
    else pine(g, x, foot, tall, colours, season === 'Winter');
  }
}
function broadleaf(g: Pen, x: number, foot: number, tall: number, colours: Palette) {
  const crown = (across: number, up: number, size: number) => {
    g.beginPath();
    g.arc(x + across * tall, foot - up * tall, size * tall, 0, TAU);
    g.fill();
  };
  g.fillStyle = colours.trunk;
  g.fillRect(x - tall * .05, foot - tall * .8, tall * .1, tall * .85);
  g.fillStyle = colours.tree;
  crown(-.3, 1, .36);
  crown(.28, .98, .34);
  crown(0, 1.3, .42);
  g.fillStyle = colours.shine;
  crown(.12, 1.42, .2);
}
function pine(g: Pen, x: number, foot: number, tall: number, colours: Palette, snowy: boolean) {
  for (let tier = 0; tier < 4; tier++) {
    const half = tall * (.42 - tier * .08), low = foot - tier * tall * .4, tip = foot - tall * (.75 + tier * .4), drop = low - tip;
    g.fillStyle = colours.tree;
    g.beginPath();
    g.moveTo(x - half, low);
    g.lineTo(x, tip);
    g.lineTo(x + half, low);
    g.fill();
    if (!snowy) continue;
    g.fillStyle = colours.snow;
    g.beginPath();
    g.moveTo(x, tip);
    g.lineTo(x + half * .62, low - drop * .38);
    g.lineTo(x + half * .1, low - drop * .5);
    g.lineTo(x - half * .4, low - drop * .55);
    g.fill();
  }
}

function drawTrain({ night, season, festive, colours }: Look, height: number) {
  const g = pen(train, LONG * unit, (TALL + 6) * unit);
  train.style.width = `${LONG * unit}px`;
  train.style.height = `${(TALL + 6) * unit}px`;
  train.style.top = `${height * .5 - (TALL + 3) * unit}px`;
  g.scale(unit, unit);
  for (let i = 0; i < COACHES; i++) {
    const x = i * COACH, last = i === 0, first = i === COACHES - 1;
    g.fillStyle = '#1b1729';
    g.fillRect(x + 10, 21, 13, 5);
    g.fillRect(x + 48, 21, 13, 5);
    if (!first) g.fillRect(x + 68, 12, 5, 8);
    g.save();
    g.clip(new Path2D(first ? `M${x + 2} 3H${x + 52}Q${x + 68} 5 ${x + 72} 18V22H${x + 2}Z`
      : last ? `M${x + 69} 3H${x + 18}Q${x + 2} 5 ${x - 1} 18V22H${x + 69}Z`
      : `M${x + 2} 3H${x + 69}V22H${x + 2}Z`));
    for (const [colour, y, deep] of [['#fff3dc', 0, 26], ['#f0793a', 15, 8], ['#594278', 3, 2.2]] as const) {
      g.fillStyle = colour;
      g.fillRect(x - 2, y, 80, deep);
    }
    g.fillStyle = colours.glass;
    for (let pane = last ? 1 : 0; pane < (first ? 4 : 5); pane++) g.fillRect(x + 8 + pane * 12, 7, 8.5, 6);
    if (first) g.fill(new Path2D(`M${x + 57} 7H${x + 63}L${x + 69} 13H${x + 57}Z`));
    if (last) g.fill(new Path2D(`M${x + 14} 7H${x + 8}L${x + 2} 13H${x + 14}Z`));
    g.restore();
  }
  if (season === 'Winter') {
    g.fillStyle = colours.snow;
    for (let i = 0; i < COACHES; i++) g.fillRect(i * COACH + (i ? 4 : 18), 1.4, i === 1 ? 63 : 48, 1.8);
  }
  if (festive) for (let i = 0; i < 27; i++) {
    const x = 6 + i * 7.6, y = 3.4 + Math.abs(Math.sin(i * Math.PI / 4)) * 3, bulb = BULBS[i % BULBS.length];
    if (night) {
      g.fillStyle = `${bulb}55`;
      g.beginPath();
      g.arc(x, y, 3.6, 0, TAU);
      g.fill();
    }
    g.fillStyle = bulb;
    g.beginPath();
    g.arc(x, y, 1.7, 0, TAU);
    g.fill();
  }
  if (!night) return;
  const nose = COACH * COACHES, beam = g.createLinearGradient(nose, 0, LONG, 0);
  beam.addColorStop(0, 'rgba(255,236,170,.75)');
  beam.addColorStop(1, 'rgba(255,236,170,0)');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(nose, 17);
  g.lineTo(LONG, 6);
  g.lineTo(LONG, 29);
  g.fill();
}

let look = lookNow();
function draw() {
  look = lookNow();
  const height = viaduct.clientHeight;
  const wanted = [viaduct.clientWidth, height, look.night, look.season, look.festive, devicePixelRatio].join();
  if (wanted === drawn || !height) return;
  if (viaduct.clientWidth !== width) stop();
  drawn = wanted;
  width = viaduct.clientWidth;
  unit = height / 240;
  drawLand(look, height);
  drawTrain(look, height);
  if (motion.matches) rest();
}

// ---- what falls: snow, blossom or leaves, only while a train is crossing

interface Flake { x: number; y: number; size: number; sway: number }
let falling = 0;
function clearAir() {
  cancelAnimationFrame(falling);
  falling = 0;
  // An empty canvas holds no memory between trains.
  air.width = air.height = 0;
}
function fall(run: Animation, length: number) {
  clearAir();
  if (!look.colours.falling) return;
  const height = viaduct.clientHeight, snow = look.season === 'Winter';
  // Soft edges suit snow, and a quarter of the pixels keeps every frame cheap on a sharp screen.
  const g = pen(air, width, height, 1);
  const flakes: Flake[] = Array.from({ length: Math.round(width / (snow ? 12 : 60)) }, () => ({ x: Math.random(), y: Math.random(), size: .5 + Math.random(), sway: Math.random() * 7 }));
  let last = performance.now();
  const step = (now: number) => {
    const seconds = Math.min(.05, (now - last) / 1000), time = Number(run.currentTime ?? length);
    last = now;
    g.clearRect(0, 0, width, height);
    g.fillStyle = look.colours.falling ?? '#fff';
    // It starts and stops gently, with the train.
    g.globalAlpha = .85 * Math.max(0, Math.min(1, time / 900, (length - time) / 1800));
    for (const flake of flakes) {
      flake.y += seconds * flake.size * (snow ? .13 : .1);
      flake.x += seconds * (.012 + Math.sin(flake.y * 12 + flake.sway) * .012);
      if (flake.y > 1.03) flake.y = -.03;
      if (flake.x > 1) flake.x = 0;
      g.beginPath();
      if (snow) g.arc(flake.x * width, flake.y * height, 1 + flake.size * 1.3, 0, TAU);
      else g.ellipse(flake.x * width, flake.y * height, 4 * flake.size, 2 * flake.size, flake.y * 14 + flake.sway, 0, TAU);
      g.fill();
    }
    falling = requestAnimationFrame(step);
  };
  falling = requestAnimationFrame(step);
}

/** Out one way, back the other. The train is drawn facing right and turned round for the return. */
const at = (x: number) => `translateX(${x}px) scaleX(${homeward ? -1 : 1})`;
function stop() {
  crossing?.cancel();
  crossing = undefined;
  clearAir();
  train.toggleAttribute('data-running', false);
}
/** With reduced motion the train simply stands on the viaduct. */
function rest() {
  stop();
  homeward = false;
  train.style.transform = at(width * .4);
  train.toggleAttribute('data-running', true);
}
function depart() {
  if (crossing || !drawn || motion.matches || typeof train.animate !== 'function') return;
  const long = LONG * unit, path = [at(-long), at(width)];
  if (homeward) path.reverse();
  train.toggleAttribute('data-running', true);
  const duration = 4500 + width * 6;
  const run = train.animate(path.map((transform) => ({ transform })), { duration, easing: 'linear' });
  crossing = run;
  fall(run, duration);
  void run.finished.then(() => {
    if (crossing !== run) return;
    stop();
    homeward = !homeward;
  }, () => {});
}

let near = false;
function watch() {
  // Older browsers get the view without the timetable.
  if (typeof IntersectionObserver !== 'function') { near = true; draw(); return; }
  // Nothing is drawn until the foot of the page is close.
  new IntersectionObserver(([entry]) => { near = entry.isIntersecting; if (near) draw(); }, { rootMargin: '400px' }).observe(viaduct);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { draw(); depart(); }
  }, { threshold: .6 }).observe(viaduct);
}
// A page prepared ahead of a click must not send its train before anyone is there to see it.
if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', watch, { once: true });
else watch();
viaduct.addEventListener('click', depart);
addEventListener('resize', () => { if (near) draw(); });
new MutationObserver(() => { if (near) draw(); else drawn = ''; }).observe(root, { attributeFilter: ['data-theme'] });
motion.addEventListener('change', () => { if (motion.matches) rest(); else { stop(); train.style.removeProperty('transform'); } });

export {};
