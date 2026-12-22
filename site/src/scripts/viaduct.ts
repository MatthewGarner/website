// The land is drawn once for each width and theme. The train is drawn once too, then only moved.
type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const DAY = { far: '#dcd2ea', mid: '#b9a7cf', near: '#594278', stone: '#8d7ba6', lit: '#a797bd', shade: '#6b5789', tree: '#3f2e59', glass: '#3b2f55' };
const NIGHT = { far: '#3a3450', mid: '#2f2944', near: '#1b1729', stone: '#4d4468', lit: '#5f5480', shade: '#282139', tree: '#171325', glass: '#ffd873' };
type Palette = typeof DAY;

const viaduct = document.querySelector<HTMLElement>('[data-viaduct]')!;
const land = viaduct.querySelector<HTMLCanvasElement>('[data-viaduct-land]')!;
const train = viaduct.querySelector<HTMLCanvasElement>('[data-viaduct-train]')!;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
/** Coach length and height, and the beam of the headlamp, in units of a 240-high scene. */
const COACH = 71, COACHES = 3, TALL = 26, BEAM = 90, LONG = COACH * COACHES + BEAM;

let width = 0, unit = 1, drawn = '';
let crossing: Animation | undefined;
let homeward = false;

function pen(canvas: HTMLCanvasElement, wide: number, high: number): Pen {
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(wide * ratio);
  canvas.height = Math.round(high * ratio);
  const g = canvas.getContext('2d')!;
  g.scale(ratio, ratio);
  return g;
}

function drawLand(night: boolean, colours: Palette, height: number) {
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

  hills(colours.near, 216, 11, 210, .4);
  g.fillStyle = colours.tree;
  for (let i = 0; i < width / 60; i++) {
    const x = (i * 211 + 40) % width, tall = (16 + (i * 37) % 24) * u, foot = height * .955;
    for (let tier = 0; tier < 4; tier++) {
      const half = tall * (.42 - tier * .08), y = foot - tier * tall * .4;
      g.beginPath();
      g.moveTo(x - half, y);
      g.lineTo(x, foot - tall * (.75 + tier * .4));
      g.lineTo(x + half, y);
      g.fill();
    }
  }
}

function drawTrain(night: boolean, colours: Palette, height: number) {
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

function draw() {
  const night = root.dataset.theme === 'dark', height = viaduct.clientHeight;
  const wanted = [viaduct.clientWidth, height, night, devicePixelRatio].join();
  if (wanted === drawn || !height) return;
  if (viaduct.clientWidth !== width) stop();
  drawn = wanted;
  width = viaduct.clientWidth;
  unit = height / 240;
  const colours = night ? NIGHT : DAY;
  drawLand(night, colours, height);
  drawTrain(night, colours, height);
  if (motion.matches) rest();
}

/** Out one way, back the other. The train is drawn facing right and turned round for the return. */
const at = (x: number) => `translateX(${x}px) scaleX(${homeward ? -1 : 1})`;
function stop() {
  crossing?.cancel();
  crossing = undefined;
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
  const run = train.animate(path.map((transform) => ({ transform })), { duration: 4500 + width * 6, easing: 'linear' });
  crossing = run;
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
