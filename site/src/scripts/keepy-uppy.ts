// Keepy-uppy at the end of the Now page: tap the ball to keep it off the ground.
// Nothing moves until the reader kicks it, and nothing is drawn again once the ball has settled.
const game = document.querySelector<HTMLElement>('[data-keepy-uppy]')!;
const pitch = game.querySelector<HTMLElement>('[data-pitch]')!;
const canvas = pitch.querySelector('canvas')!;
const count = game.querySelector<HTMLElement>('[data-count]')!;
const record = game.querySelector<HTMLElement>('[data-best]')!;
const result = game.querySelector<HTMLElement>('[data-result]')!;
const button = game.querySelector<HTMLButtonElement>('[data-kick]')!;

const TAU = Math.PI * 2, RADIUS = 38, TURF = 46, GRAVITY = 1050, STRIPE = 90, REACH = 26;
const DAY = { grass: '#4c7a5c', mown: '#53845f', line: '#fffaf0', ball: '#fffaf0', patch: '#24212c' };
const NIGHT = { grass: '#23403a', mown: '#284841', line: '#b9b4c6', ball: '#ece7da', patch: '#1b1824' };
const bestKey = 'mg:keepy-uppy';

let width = 0, height = 0, frame = 0, last = 0;
let ups = 0, best = 0, inAir = false;
const ball = { x: 0, y: 0, across: 0, down: 0, angle: .3, spin: 0 };
try { best = Math.max(0, Math.floor(Number(localStorage.getItem(bestKey)))) || 0; } catch {}

const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
function tally() {
  count.textContent = String(ups);
  record.textContent = best ? `Your best is ${best}` : 'Tap the ball to keep it up';
}

// ---- drawing

function draw() {
  const g = canvas.getContext('2d')!, colours = document.documentElement.dataset.theme === 'dark' ? NIGHT : DAY;
  const ratio = Math.min(2, devicePixelRatio || 1), floor = height - TURF;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.fillStyle = colours.grass;
  g.fillRect(0, 0, width, height);
  g.fillStyle = colours.mown;
  for (let x = 0; x < width; x += STRIPE * 2) g.fillRect(x, 0, STRIPE, height);
  g.fillStyle = colours.line;
  g.fillRect(0, floor, width, 5);
  // The shadow gathers as the ball comes down.
  const near = Math.max(0, 1 - (floor - RADIUS - ball.y) / height);
  g.fillStyle = `rgba(20, 30, 30, ${.12 + .22 * near})`;
  g.beginPath();
  g.ellipse(ball.x, floor + 6, RADIUS * (.55 + .4 * near), 6, 0, 0, TAU);
  g.fill();
  g.save();
  g.translate(ball.x, ball.y);
  g.rotate(ball.angle);
  g.beginPath();
  g.arc(0, 0, RADIUS, 0, TAU);
  g.fillStyle = colours.ball;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = g.strokeStyle = colours.patch;
  g.lineWidth = 2.4;
  const patch = (x: number, y: number, turn: number) => {
    g.beginPath();
    for (let i = 0; i < 5; i++) g.lineTo(x + Math.cos(turn + i * TAU / 5) * RADIUS * .36, y + Math.sin(turn + i * TAU / 5) * RADIUS * .36);
    g.fill();
  };
  patch(0, 0, -Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const turn = -Math.PI / 2 + i * TAU / 5, x = Math.cos(turn) * RADIUS, y = Math.sin(turn) * RADIUS;
    g.beginPath();
    g.moveTo(x * .34, y * .34);
    g.lineTo(x * .7, y * .7);
    g.stroke();
    patch(x * .98, y * .98, turn + Math.PI);
  }
  g.restore();
  g.lineWidth = 1.6;
  g.strokeStyle = colours.patch;
  g.beginPath();
  g.arc(0, 0, RADIUS, 0, TAU);
  g.stroke();
  g.restore();
}

function lay() {
  if (pitch.clientWidth === width && pitch.clientHeight === height) return;
  cancelAnimationFrame(frame);
  frame = 0;
  width = pitch.clientWidth;
  height = pitch.clientHeight;
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  Object.assign(ball, { x: width * .62, y: height - TURF - RADIUS, across: 0, down: 0, spin: 0 });
  if (inAir) drop();
  draw();
}

// ---- the game

function drop() {
  inAir = false;
  result.textContent = `You kept it up ${times(ups)}. Your best is ${best}.`;
}

function step(now: number) {
  // It starts leisurely and quickens with every kick, up to twice the pace, or a run would never end.
  const pace = inAir ? Math.min(2, 1 + ups * .02) : 1;
  const seconds = Math.min(.04, (now - last) / 1000) * pace, floor = height - TURF - RADIUS;
  last = now;
  ball.down += GRAVITY * seconds;
  ball.x += ball.across * seconds;
  ball.y += ball.down * seconds;
  ball.angle += ball.spin * seconds;
  if (ball.x < RADIUS || ball.x > width - RADIUS) {
    ball.x = Math.max(RADIUS, Math.min(width - RADIUS, ball.x));
    ball.across *= -.8;
    ball.spin *= -1;
  }
  let settled = false;
  if (ball.y > floor) {
    if (inAir) drop();
    ball.y = floor;
    if (Math.abs(ball.down) < 70) {
      ball.down = 0;
      ball.across *= .96;
      settled = Math.abs(ball.across) < 5;
    } else {
      ball.down *= -.5;
      ball.across *= .8;
    }
    ball.spin = ball.across / RADIUS;
  }
  draw();
  frame = settled ? 0 : requestAnimationFrame(step);
}

/** A kick sends the ball up and away from where it was struck. */
function kick(from: number) {
  if (!inAir) ups = 0;
  inAir = true;
  ups++;
  ball.down = -(560 + Math.random() * 70);
  ball.across = Math.max(-190, Math.min(190, (ball.x - from) * 5.5 + (Math.random() - .5) * 50));
  ball.spin = ball.across / 34;
  if (ups > best) {
    best = ups;
    try { localStorage.setItem(bestKey, String(best)); } catch {}
  }
  tally();
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
}

pitch.addEventListener('pointerdown', (event) => {
  if (event.button) return;
  const box = pitch.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
  if (Math.hypot(ball.x - x, ball.y - y) < RADIUS + REACH) kick(x);
});
// The button plays by timing alone: it only connects once the ball has come down, and steers it towards the middle.
button.addEventListener('click', () => { if (ball.y > height * .45) kick(ball.x + (ball.x - width / 2) * .06); });
button.addEventListener('keydown', (event) => { if (event.repeat) event.preventDefault(); });

// Safari can run this before the styles arrive, so the pitch is measured again whenever its size settles.
if ('ResizeObserver' in window) new ResizeObserver(lay).observe(pitch); else (window as Window).addEventListener('resize', lay);
new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
tally();
game.hidden = false;
lay();
export {};
