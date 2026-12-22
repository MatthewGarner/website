// Mist is a coarse grid of densities, painted at one pixel a cell and stretched smooth by the browser.
const valley = document.querySelector<HTMLElement>('[data-valley]')!;
const canvas = valley.querySelector<HTMLCanvasElement>('[data-mist]')!;
const signpost = valley.querySelector<HTMLElement>('[data-signpost]')!;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const g = canvas.getContext('2d')!;
const CELL = 11, REACH = 8;
/** Seconds without a touch before the mist begins to lift by itself, and how long that takes. */
const PATIENCE = 4, LIFTING = 4;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

const grain = Float32Array.from({ length: 4096 }, () => Math.random());
const speck = (x: number, y: number) => grain[((y & 63) << 6) + (x & 63)];
/** Smooth noise from 0 to 1. */
function billow(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(speck(i, j), speck(i + 1, j), a), mix(speck(i, j + 1), speck(i + 1, j + 1), a), b);
}

let columns = 0, rows = 0, density = new Float32Array(), image: ImageData;
let still = 0, clock = 0, last = 0, frame = 0, visible = false, lifted = false;

function lay() {
  const wide = Math.max(1, Math.round(valley.clientWidth / CELL)), high = Math.max(1, Math.round(valley.clientHeight / CELL));
  if (wide === columns && high === rows) return;
  columns = canvas.width = wide;
  rows = canvas.height = high;
  density = new Float32Array(columns * rows).fill(1);
  image = g.createImageData(columns, rows);
  paint();
}
function paint() {
  const night = document.documentElement.dataset.theme === 'dark';
  const [red, green, blue] = night ? [74, 65, 100] : [226, 221, 236];
  const lift = lifted || motion.matches ? 1 : clamp((still - PATIENCE) / LIFTING);
  const { data } = image;
  // Read as it opens, since the page may still be settling when the mist is laid.
  const post = lift ? { x: (signpost.offsetLeft + signpost.offsetWidth / 2) / CELL, y: (signpost.offsetTop + signpost.offsetHeight * .4) / CELL } : { x: 0, y: 0 };
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < columns; x++, i++) {
    const cloud = billow(x * .07 + clock * .25, y * .13) * .65 + billow(x * .17 - clock * .3, y * .3 + 9) * .35;
    const opening = lift && lift * Math.max(0, 1.3 - Math.hypot((x - post.x) / 20, (y - post.y) / 15));
    const thick = clamp(density[i] * 1.12 - opening) * (.8 + .32 * cloud);
    const light = cloud * 22;
    data[i * 4] = red + light;
    data[i * 4 + 1] = green + light;
    data[i * 4 + 2] = blue + light * .8;
    data[i * 4 + 3] = Math.min(252, thick * 262);
  }
  g.putImageData(image, 0, 0);
}
function drift(now: number) {
  frame = requestAnimationFrame(drift);
  if (now - last < 45) return;
  const seconds = Math.min(.1, (now - last) / 1000);
  last = now;
  still += seconds;
  clock += seconds;
  // It creeps back over whatever has been wiped.
  for (let i = 0; i < density.length; i++) density[i] = Math.min(1, density[i] + seconds * .07);
  paint();
}
function run() {
  cancelAnimationFrame(frame);
  frame = 0;
  lay();
  if (motion.matches) paint();
  else if (visible && !document.hidden) frame = requestAnimationFrame(drift);
}

let trail: { x: number; y: number } | undefined;
function wipe(event: PointerEvent) {
  const box = valley.getBoundingClientRect();
  const to = { x: (event.clientX - box.left) / CELL, y: (event.clientY - box.top) / CELL }, from = trail ?? to;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3));
  trail = to;
  // Playing in the mist postpones its lifting, but never hides a signpost already found.
  if (still < PATIENCE) still = 0;
  for (let step = 1; step <= steps; step++) {
    const cx = mix(from.x, to.x, step / steps), cy = mix(from.y, to.y, step / steps);
    for (let y = Math.max(0, Math.floor(cy - REACH)); y < Math.min(rows, cy + REACH); y++) {
      for (let x = Math.max(0, Math.floor(cx - REACH)); x < Math.min(columns, cx + REACH); x++) {
        const far = Math.hypot(x - cx, y - cy) / REACH;
        // Below zero, so a wiped patch stays clear for a few seconds.
        if (far < 1) density[y * columns + x] = Math.max(-.3, density[y * columns + x] - (1 - far * far) * .5);
      }
    }
  }
  if (motion.matches) paint();
}
valley.addEventListener('pointerdown', (event) => { trail = undefined; wipe(event); }, { passive: true });
valley.addEventListener('pointermove', wipe, { passive: true });
for (const end of ['pointerleave', 'pointerup', 'pointercancel'] as const) valley.addEventListener(end, () => { trail = undefined; });
// Keyboard readers must be able to see where they are.
signpost.addEventListener('focusin', () => { lifted = true; paint(); });

lay();
addEventListener('resize', lay);
if (typeof IntersectionObserver === 'function') new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(valley);
else { visible = true; run(); }
new MutationObserver(paint).observe(document.documentElement, { attributeFilter: ['data-theme'] });
document.addEventListener('visibilitychange', run);
motion.addEventListener('change', run);

export {};
