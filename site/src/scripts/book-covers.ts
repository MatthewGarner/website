import type { BookArt } from '../lib/book-art';
import { drawings, PAGE } from './book-cover-art';

interface Cover {
  art: BookArt;
  jacket: HTMLElement;
  volume: HTMLElement;
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  clock: number;
  // A canvas starts at 300 × 150, whatever its place on the page. Draw once it has been measured.
  sized: boolean;
  visible: boolean;
  active: boolean;
  release: number;
  // Eased towards the target, so covers have a little weight.
  x: number; y: number; near: number;
  targetX: number; targetY: number;
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector<HTMLButtonElement>('[data-covers-toggle]');
const covers: Cover[] = [];
let paused = false;
let frame = 0;
let previous = 0;

function draw(cover: Cover) {
  const { g, canvas, clock, x, y, near } = cover;
  if (!cover.sized) return;
  g.setTransform(canvas.width / PAGE.width, 0, 0, canvas.height / PAGE.height, 0, 0);
  drawings[cover.art]({ g, t: clock, x, y, near });
  canvas.dataset.drawn = '';
}

function pose(cover: Cover) {
  const { volume, x, y, near } = cover;
  volume.style.setProperty('--turn', `${(x * 19).toFixed(2)}deg`);
  volume.style.setProperty('--nod', `${(-y * 8).toFixed(2)}deg`);
  volume.style.setProperty('--near', near.toFixed(3));
  volume.style.setProperty('--shine', `${(50 - x * 45).toFixed(1)}%`);
}

const settled = (cover: Cover) => Math.abs(cover.x - cover.targetX) + Math.abs(cover.y - cover.targetY) + Math.abs(cover.near - Number(cover.active)) < .004;
const moving = (cover: Cover) => cover.visible && !motion.matches && (!paused || !settled(cover));

function tick(now: number) {
  frame = 0;
  const elapsed = Math.min(.05, previous ? (now - previous) / 1000 : .016);
  previous = now;
  const ease = 1 - Math.exp(-elapsed * 9);
  for (const cover of covers.filter(moving)) {
    cover.x += (cover.targetX - cover.x) * ease;
    cover.y += (cover.targetY - cover.y) * ease;
    cover.near += (Number(cover.active) - cover.near) * ease;
    if (settled(cover)) { cover.x = cover.targetX; cover.y = cover.targetY; cover.near = Number(cover.active); }
    if (!paused) cover.clock += elapsed * (.7 + cover.near * .9);
    pose(cover);
    draw(cover);
  }
  run();
}
function run() {
  if (frame) return;
  if (covers.some(moving)) frame = requestAnimationFrame(tick);
  else previous = 0;
}

function rest(cover: Cover) {
  clearTimeout(cover.release);
  cover.active = false;
  cover.targetX = cover.targetY = 0;
  run();
}
function look(cover: Cover, event?: PointerEvent) {
  if (motion.matches) return;
  clearTimeout(cover.release);
  cover.active = true;
  if (event) {
    // The jacket stays put while its book turns, so the pointer cannot fall off the edge.
    const box = cover.jacket.getBoundingClientRect();
    cover.targetX = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1));
    cover.targetY = Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1));
  }
  run();
}

const sizes = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const cover = covers.find(({ canvas }) => canvas === target)!;
    const ratio = Math.min(2, devicePixelRatio || 1);
    const width = Math.round(cover.canvas.clientWidth * ratio), height = Math.round(cover.canvas.clientHeight * ratio);
    if (!width || !height || (cover.sized && width === cover.canvas.width && height === cover.canvas.height)) continue;
    cover.sized = true;
    cover.canvas.width = width;
    cover.canvas.height = height;
    draw(cover);
  }
});
const sight = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) covers.find(({ jacket }) => jacket === target)!.visible = isIntersecting;
  run();
});

for (const [index, canvas] of document.querySelectorAll<HTMLCanvasElement>('canvas[data-book-art]').entries()) {
  const g = canvas.getContext('2d');
  if (!g) continue;
  const jacket = canvas.closest<HTMLElement>('.book-jacket')!;
  const cover: Cover = {
    art: canvas.dataset.bookArt as BookArt, jacket, volume: canvas.closest<HTMLElement>('.book-volume')!, canvas, g,
    clock: 4 + index * 3, sized: false, visible: false, active: false, release: 0, x: 0, y: 0, near: 0, targetX: 0, targetY: 0,
  };
  covers.push(cover);
  jacket.addEventListener('pointerenter', (event) => look(cover, event));
  jacket.addEventListener('pointermove', (event) => look(cover, event));
  jacket.addEventListener('pointercancel', () => rest(cover));
  jacket.addEventListener('pointerleave', (event) => {
    // A tap ends at once; let the book stay lifted long enough to be seen.
    if (event.pointerType === 'touch' && cover.active) cover.release = window.setTimeout(() => rest(cover), 1200);
    else rest(cover);
  });
  // A linked title brings its cover forward for keyboard readers too.
  const entry = jacket.closest('.book-entry')!;
  entry.addEventListener('focusin', () => look(cover));
  entry.addEventListener('focusout', () => rest(cover));
  sizes.observe(canvas);
  sight.observe(jacket);
}

function preference() {
  if (toggle) toggle.hidden = motion.matches || !covers.length;
  if (motion.matches) for (const cover of covers) {
    rest(cover);
    cover.x = cover.y = cover.near = 0;
    pose(cover);
    draw(cover);
  }
  run();
}
toggle?.addEventListener('click', () => {
  paused = !paused;
  toggle.textContent = paused ? 'Play covers' : 'Pause covers';
  run();
});
motion.addEventListener('change', preference);
preference();
