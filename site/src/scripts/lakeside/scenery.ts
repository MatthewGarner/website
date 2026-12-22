import { moonAt, nearShore, shore, sunAt, type Stage } from './stage';
import { LOOKS, moonPhase, starlight, type Hour, type Season } from './hour';
import { CREAM, SNOW, TAU, blend, css, disc, halo, mix, rgb, sequence, sheet, smooth, type Pen, type RGB } from './paint';

const INKY = rgb('#1c1434'), SUNSET = rgb('#ff9c5e');

// ---- sky

/** A square of stars, big enough to turn slowly overhead through the night. */
export function starfield({ width, height }: Stage) {
  const size = Math.ceil(Math.hypot(width, height) * 1.25), { canvas, g } = sheet(size, size), next = sequence(5);
  const band = () => (next() + next() + next() - 1.5) * size;
  g.translate(size / 2, size / 2);
  g.rotate(.7);
  for (let i = 0; i < 150; i++) {
    const x = (next() - .5) * size, y = band() * .1 + size * .13;
    const tint = i % 4 ? '170,150,225' : '255,205,180';
    halo(g, x, y, 0, size * (.02 + next() * .06), [[0, `rgba(${tint},.055)`], [1, `rgba(${tint},0)`]]);
  }
  for (let i = 0; i < 2600; i++) {
    const milky = i % 2, x = (next() - .5) * size, y = milky ? band() * .12 + size * .13 : (next() - .5) * size;
    const size2 = Math.pow(next(), milky ? 9 : 6), warmth = next();
    const tint: RGB = warmth < .3 ? [180, 200, 255] : warmth < .45 ? [255, 200, 160] : [255, 255, 255];
    g.fillStyle = css(blend([255, 250, 238], tint, .5), .28 + .72 * size2);
    disc(g, x, y, .45 + size2 * .85);
  }
  return canvas;
}

export interface Cloud { x: number; y: number; speed: number; puffs: [number, number, number][]; span: number; width: number; height: number; canvas?: HTMLCanvasElement }
export function cloudscape({ phone }: Stage): Cloud[] {
  const next = sequence(31);
  return Array.from({ length: 7 }, (_, i) => {
    const count = 9 + Math.floor(next() * 6), span = (phone ? 95 : 170) * (.6 + next());
    const puffs = Array.from({ length: count }, (_, k): [number, number, number] => {
      const swell = Math.sin(Math.PI * k / (count - 1));
      return [(k / (count - 1) - .5) * span, -swell * span * .1 * next(), span * (.05 + .1 * swell * (.5 + next() * .6))];
    });
    return { x: (i + .4 * next()) / 7, y: .8 + next() * .17, speed: .0022 + next() * .0024, puffs, span, width: span * 1.4, height: span * .5 };
  });
}
/** Clouds sit this far down their own canvas. */
export const CLOUD_BASE = .78;
function lightClouds(clouds: Cloud[], hour: Hour, stage: Stage) {
  const { altitude, light, glow, sky, weather } = hour, open = weather === 'Clear' ? 1 : 0;
  const source = altitude > -.1 ? sunAt(hour, stage) : moonAt(hour, stage);
  const body = blend(blend(sky[1], sky[2], .55), SNOW, .12 + .42 * light * (open ? 1 : .5));
  const lit = blend(blend(sky[2], SNOW, .25 + .65 * light), rgb('#ffc08a'), glow * .55 * (open ? 1 : .4));
  for (const cloud of clouds) {
    const { span, width, height } = cloud, { canvas, g } = sheet(width, height, 1.5, cloud.canvas);
    const toward = source.x < cloud.x * stage.width ? -1 : 1;
    const puffs = (colour: RGB, shift: number, lift: number, size: number) => {
      g.fillStyle = css(colour);
      g.beginPath();
      for (const [x, y, r] of cloud.puffs) { g.moveTo(x + r, y - r * lift); g.arc(x + toward * r * shift, y - r * lift, r * size, 0, TAU); }
      g.fill();
    };
    g.translate(width / 2, height * CLOUD_BASE);
    g.beginPath();
    g.rect(-width, -height, width * 2, height + span * .012);
    g.clip();
    puffs(body, 0, 0, 1);
    g.globalCompositeOperation = 'source-atop';
    puffs(lit, .24, .34, .86);
    puffs(blend(lit, [255, 255, 250], .45), .42, .62, .6);
    const base = g.createLinearGradient(0, -height * .5, 0, span * .02);
    base.addColorStop(.5, css(body, 0));
    base.addColorStop(1, css(body, .95));
    g.fillStyle = base;
    g.fillRect(-width, -height, width * 2, height * 2);
    cloud.canvas = canvas;
  }
}

let curtain: HTMLCanvasElement | undefined;
export function aurora(g: Pen, t: number, strength: number, { width, horizon, phone }: Stage) {
  if (!curtain) {
    const made = sheet(4, 256), fill = made.g.createLinearGradient(0, 0, 0, 256);
    for (const [at, colour] of [[0, 'rgba(150,90,220,0)'], [.45, 'rgba(140,110,230,.3)'], [.86, 'rgba(190,245,130,.85)'], [1, 'rgba(190,245,130,0)']] as const) fill.addColorStop(at, colour);
    made.g.fillStyle = fill;
    made.g.fillRect(0, 0, 4, 256);
    curtain = made.canvas;
  }
  const strips = phone ? 96 : 110;
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 2; band++) for (let i = 0; i < strips; i++) {
    const u = i / strips;
    const foot = horizon * (.66 - band * .16) + Math.sin(u * 5 + t * .13 + band * 2) * horizon * .07 + Math.sin(u * 13 - t * .2) * horizon * .022;
    const fold = Math.pow(.5 + .5 * Math.sin(u * 9 + t * .35 + band) * Math.cos(u * 23 - t * .27), 1.4);
    const tall = horizon * (.24 + .24 * fold), x = Math.round(u * width);
    g.globalAlpha = .42 * strength * (.22 + fold);
    g.drawImage(curtain, x, foot - tall, Math.round((i + 1) / strips * width) - x, tall);
  }
  g.restore();
}

// ---- near bank

const wave = (x: number, size: number, rate: number, shift: number) => size * Math.sin(x * rate + shift);
/** The two edges of the near ground, as a share of the scene's height, from left (0) to right (1). */
export const bankAt = (x: number, phone: boolean) =>
  (phone ? .86 : .872) - smooth(.52, 1.02, x) * .052 - smooth(.3, -.05, x) * .05 + wave(x, .007, 11, .6) + wave(x, .0035, 27, 2);
export const laneAt = (x: number) => .955 - smooth(.7, 1, x) * .02 + wave(x, .009, 5, .2) + wave(x, .003, 23, 2);

function slope(g: Pen, edge: (x: number) => number, colour: RGB, furrows: number, shift: number, { width, height }: Stage, { sky, glow }: Hour) {
  const shape = new Path2D(), brow = new Path2D();
  shape.moveTo(0, height);
  for (let i = 0; i <= 160; i++) { shape.lineTo(i / 160 * width, edge(i / 160) * height); brow.lineTo(i / 160 * width, edge(i / 160) * height); }
  shape.lineTo(width, height);
  const fill = g.createLinearGradient(0, edge(.5) * height - 20, 0, height);
  fill.addColorStop(0, css(blend(colour, sky[2], .12 + .1 * glow)));
  fill.addColorStop(1, css(blend(colour, [18, 12, 34], .42)));
  g.fillStyle = fill;
  g.fill(shape);
  g.save();
  g.clip(shape);
  g.lineWidth = 1.2;
  for (let i = 1; i <= furrows; i++) {
    g.strokeStyle = css(blend(colour, i % 2 ? CREAM : [20, 14, 40], .35), .2);
    g.setLineDash([22 + i * 11, 8 + i * 4]);
    g.lineDashOffset = i * 37 + shift;
    g.beginPath();
    for (let k = 0; k <= 70; k++) g.lineTo(k / 70 * width, edge(k / 70) * height + i * i * .9 + i * 5 + Math.sin(k / 5 + i) * i);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = css(blend(colour, blend(sky[2], CREAM, .4), .6), .75);
  g.lineWidth = 1.6;
  g.stroke(brow);
}

function pine(g: Pen, x: number, y: number, tall: number, colour: RGB, edge: string, toward: number) {
  g.fillStyle = css(blend(colour, [60, 30, 40], .4));
  g.fillRect(x - tall * .014, y - tall * .2, tall * .028, tall * .21);
  for (let i = 0; i < 8; i++) {
    const u = i / 8, foot = y - tall * (.09 + u * .8), half = tall * .21 * (1 - u * .86);
    g.fillStyle = css(colour);
    g.beginPath();
    g.moveTo(x - half, foot + half * .16);
    g.quadraticCurveTo(x - half * .3, foot - half * .12, x, foot - tall * .2);
    g.quadraticCurveTo(x + half * .3, foot - half * .12, x + half, foot + half * .16);
    g.quadraticCurveTo(x, foot - half * .1, x - half, foot + half * .16);
    g.fill();
    g.fillStyle = edge;
    g.beginPath();
    g.moveTo(x + toward * half, foot + half * .14);
    g.quadraticCurveTo(x + toward * half * .3, foot - half * .12, x, foot - tall * .19);
    g.quadraticCurveTo(x + toward * half * .26, foot - half * .02, x + toward * half, foot + half * .14);
    g.fill();
  }
}

interface Boughs { limbs: [number, number, number, number, number][]; tips: [number, number, number][] }
const grown = new Map<number, Boughs>();
function boughs(seed: number): Boughs {
  const known = grown.get(seed);
  if (known) return known;
  const next = sequence(seed * 7919 + 3), tree: Boughs = { limbs: [], tips: [] };
  const grow = (x: number, y: number, angle: number, length: number, depth: number, thick: number) => {
    const x2 = x + Math.cos(angle) * length, y2 = y + Math.sin(angle) * length;
    tree.limbs.push([x, y, x2, y2, thick]);
    if (depth < 3) tree.tips.push([x2, y2, next()]);
    if (!depth) return;
    const forks = depth > 4 ? 2 : 2 + Number(next() < .4);
    for (let i = 0; i < forks; i++) {
      grow(x2, y2, angle + (i - (forks - 1) / 2) * (.5 + next() * .28) + (next() - .5) * .3 - (angle + 1.57) * .12, length * (.7 + next() * .14), depth - 1, thick * .66);
    }
  };
  grow(0, 0, -Math.PI / 2 + (next() - .5) * .12, .25, 6, .052);
  grown.set(seed, tree);
  return tree;
}
const LEAVES: Record<Season, RGB[] | null> = {
  Winter: null,
  Spring: ['#d9829f', '#f2b0c2', '#ffdfe4'].map(rgb),
  Summer: ['#3d6b50', '#6b9655', '#a6c265'].map(rgb),
  Autumn: ['#a84a2c', '#e27a35', '#ffb857'].map(rgb),
};
function broadleaf(g: Pen, x: number, y: number, tall: number, seed: number, toward: number, { season, weather, light, glow }: Hour) {
  const { limbs, tips } = boughs(seed), leaves = LEAVES[season];
  g.save();
  g.translate(x, y);
  g.scale(tall, tall);
  g.lineCap = 'round';
  g.strokeStyle = css(blend(blend(rgb('#120e1e'), rgb('#4a3550'), light), rgb('#5c2f45'), glow * .4));
  for (const [x1, y1, x2, y2, thick] of limbs) {
    g.lineWidth = Math.max(thick, .0045);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  if (leaves) {
    const night = rgb('#1c1735');
    leaves.forEach((leaf, layer) => {
      const shaded = leaf.map((value, i) => value * mix(night[i] / 255, 1, light)) as RGB;
      g.fillStyle = css(blend(shaded, SUNSET, glow * .18));
      g.beginPath();
      tips.forEach(([tx, ty, size], i) => {
        if (layer && (i + layer) % (layer + 1)) return;
        const r = (.05 - .012 * layer) * (.7 + size * .6) * (season === 'Spring' ? .85 : 1);
        const cx = tx + toward * layer * .012, cy = ty - layer * .018;
        g.moveTo(cx + r, cy);
        g.arc(cx, cy, r, 0, TAU);
      });
      g.fill();
    });
  } else if (weather === 'Snow') {
    g.strokeStyle = css(SNOW, .4 + .4 * light);
    for (const [x1, y1, x2, y2, thick] of limbs) if (Math.abs(x2 - x1) > Math.abs(y2 - y1) * .6) {
      g.lineWidth = Math.max(thick * .45, .004);
      g.beginPath(); g.moveTo(x1, y1 - thick * .4); g.lineTo(x2, y2 - thick * .4); g.stroke();
    }
  }
  g.restore();
}

/** The milecastle's middle, foot and unit of size. */
export function milecastle({ width, height, phone }: Stage) {
  const x = phone ? .74 : .7;
  return { x: x * width, y: bankAt(x, phone) * height + 3, size: height * .05 };
}
/** A stretch of Hadrian's Wall, some way south of where the Romans left it. */
function romanWall(g: Pen, stage: Stage, { weather, light, glow }: Hour, toward: (x: number) => number) {
  const { width, height, phone } = stage, course = height * .0135;
  const stone = blend(blend(rgb('#2c2444'), rgb('#c9bccb'), .12 + .8 * light), SUNSET, glow * .3), shade = blend(stone, rgb('#2a1f45'), .45);
  for (let x = .56 * width, i = 0; x < width + course; x += course * 1.02, i++) {
    const y = bankAt(x / width, phone) * height + 2;
    for (let r = 0; r < 3; r++) {
      g.fillStyle = css(blend(stone, shade, ((i * 7 + r * 5) % 6) / 6 * .65 + (r ? 0 : .2)));
      g.fillRect(x + (r % 2) * course * .5, y - course * .58 * (r + 1), course * .95, course * .52);
    }
    if (weather === 'Snow') { g.fillStyle = css(blend(stone, SNOW, .8)); g.fillRect(x, y - course * 1.95, course * 1.1, course * .24); }
  }
  const { x, y, size: s } = milecastle(stage), side = toward(x);
  const block = (bx: number, by: number, w: number, h: number) => {
    g.fillStyle = css(stone);
    g.fillRect(bx, by, w, h);
    g.fillStyle = css(shade, .8);
    g.fillRect(side < 0 ? bx + w * .72 : bx, by, w * .28, h);
    g.fillStyle = css(shade, .35);
    for (let r = 0; r < h / (course * .6) - 1; r++) for (let q = 0; q < w / course; q++) if ((q * 5 + r * 3) % 4 === 0) g.fillRect(bx + q * course, by + r * course * .6 + 2, course * .85, course * .42);
  };
  block(x - s * .75, y - s * 1.05, s * 1.5, s * 1.12);
  for (let i = 0; i < 5; i++) block(x - s * .75 + i * s * .325, y - s * 1.27, s * .2, s * .24);
  g.fillStyle = '#17102a';
  g.beginPath();
  g.arc(x, y - s * .42, s * .22, Math.PI, 0);
  g.lineTo(x + s * .22, y + s * .07);
  g.lineTo(x - s * .22, y + s * .07);
  g.fill();
  if (light < .4) halo(g, x, y - s * .3, 0, s * 1.1, [[0, 'rgba(255,190,90,.5)'], [1, 'rgba(255,190,90,0)']]);
}

export function sheep(g: Pen, x: number, y: number, s: number, facing: number, grazing: boolean, { light, glow }: Hour) {
  const fleece = blend(blend(rgb('#6d6496'), CREAM, .12 + .88 * light), rgb('#ffc49a'), glow * .35), dark = '#241a2c', nod = grazing ? .36 : 0;
  const wool = (tufts: number[][]) => {
    g.beginPath();
    for (const [a, b, r] of tufts) { g.moveTo(x + (a + r) * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, TAU); }
    g.fill();
  };
  g.fillStyle = dark;
  for (const leg of [-.45, -.22, .2, .42]) g.fillRect(x + leg * s, y - s * .36, s * .09, s * .37);
  g.fillStyle = css(blend(fleece, rgb('#6a5a96'), .32));
  wool([[-.4, -.56, .31], [0, -.62, .39], [.38, -.56, .31]]);
  g.fillStyle = css(fleece);
  wool([[-.42, -.68, .26], [-.12, -.82, .31], [.2, -.8, .3], [.45, -.66, .24]]);
  g.fillStyle = dark;
  g.beginPath(); g.ellipse(x + facing * s * .8, y - s * (.8 - nod), s * .2, s * .14, facing * (.5 + nod), 0, TAU); g.fill();
  g.beginPath(); g.ellipse(x + facing * s * .66, y - s * (.94 - nod), s * .1, s * .05, -facing * .4, 0, TAU); g.fill();
}

// ---- layers painted once for each step of the hour

export interface Orb { x: number; y: number; radius: number; moon: boolean }
export interface Layers {
  sky: HTMLCanvasElement; bank: HTMLCanvasElement; bankTop: number;
  water: CanvasGradient; grass: [string, string]; petals: string[] | null;
  orb?: Orb;
}
function moonface(g: Pen, x: number, y: number, r: number, alpha: number, sky: RGB) {
  const phase = moonPhase(), across = Math.cos(phase * TAU), waxing = phase < .5;
  halo(g, x, y, r * .7, r * 6, [[0, css([215, 210, 255], .3 * alpha)], [1, css([215, 210, 255], 0)]]);
  g.fillStyle = css(blend(sky, [190, 180, 230], .22), alpha);
  disc(g, x, y, r);
  g.fillStyle = css(rgb('#fff6dc'), alpha);
  g.beginPath();
  g.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !waxing);
  g.ellipse(x, y, Math.abs(across) * r, r, 0, Math.PI / 2, -Math.PI / 2, waxing ? across > 0 : across < 0);
  g.fill();
  g.fillStyle = css([200, 186, 190], .28 * alpha);
  for (const [cx, cy, size] of [[-.3, -.25, .2], [.25, .1, .26], [-.1, .45, .14], [.35, -.45, .1]]) {
    if (across > .1 && (waxing ? 1 : -1) * cx < across * .95) continue;
    disc(g, x + cx * r, y + cy * r, size * r);
  }
}
export function paintLayers(stage: Stage, hour: Hour, stars: HTMLCanvasElement, clouds: Cloud[], old?: Layers): Layers {
  const { width, height, horizon, phone, ratio } = stage, { minutes, season, weather, altitude, light, glow, sky } = hour, big = phone ? .9 : 1;
  lightClouds(clouds, hour, stage);
  const above = sheet(width, horizon + 4, ratio, old?.sky);
  let g = above.g;
  const air = g.createLinearGradient(0, 0, 0, horizon * 1.02);
  // The bright horizon stays below the words, however far down the page they run.
  const middle = Math.min(.85, Math.max(.55, stage.copy.bottom / horizon));
  sky.forEach((colour, i) => air.addColorStop([0, middle, 1][i], css(colour)));
  g.fillStyle = air;
  g.fillRect(0, 0, width, horizon + 4);
  const dark = starlight(hour);
  if (dark > .01) {
    g.save();
    g.globalAlpha = dark;
    g.translate(width * .63, height * .08);
    g.rotate(-minutes / 1440 * TAU);
    g.drawImage(stars, -stars.width / 2, -stars.height / 2);
    g.restore();
  }
  let orb: Orb | undefined;
  if (altitude < -.05) {
    const { x, y } = moonAt(hour, stage), radius = height * .036 * big;
    moonface(g, x, y, radius, smooth(.05, .25, -altitude) * (weather === 'Clear' ? 1 : .45), sky[0]);
    orb = { x, y, radius, moon: true };
  }
  if (altitude > -.16) {
    const { x, y } = sunAt(hour, stage), radius = height * .043 * big, strength = { Clear: 1, Mist: .75, Rain: .35, Snow: .35 }[weather];
    const colour = blend(rgb('#ff6a3a'), rgb('#fffbe8'), smooth(.08, .6, altitude));
    halo(g, x, y, radius * .5, height * (.42 + .35 * glow), [
      [0, css(blend(colour, rgb('#ffd9a0'), .3), .75 * strength)], [.25, css(blend(colour, rgb('#ffc090'), .4), .26 * strength)], [1, css(colour, 0)],
    ]);
    g.fillStyle = css(colour, weather === 'Rain' ? .2 : 1);
    disc(g, x, y, radius);
    orb = { x, y, radius, moon: false };
  }

  const bankTop = Math.floor(height * .55), below = sheet(width, height - bankTop, ratio, old?.bank);
  g = below.g;
  g.translate(0, -bankTop);
  const { near, low } = LOOKS[season], snowy = weather === 'Snow', cover = snowy ? .86 : 0, night = rgb('#191430');
  const tint = (colour: RGB) => blend(blend(night, colour, .12 + .88 * light), rgb('#7a3f5e'), glow * .42);
  const nearColour = blend(tint(blend(near, SNOW, cover)), night, weather === 'Rain' ? .15 : 0);
  const frontColour = blend(nearColour, INKY, snowy ? .3 : .52);
  const toward = (x: number) => orb && orb.x < x ? -1 : 1;
  slope(g, (x) => bankAt(x, phone), nearColour, 7, 0, stage, hour);
  romanWall(g, stage, hour, toward);
  const needles = blend(tint(rgb('#3f5a58')), INKY, .3);
  const edge = snowy ? css(blend(needles, SNOW, .35 + .5 * light), .9) : css(blend(needles, blend(low, SUNSET, glow), .35 * light + .4 * glow), .55);
  const pines = phone ? [[.04, .15], [.13, .19], [.225, .12]] : [[.012, .2], [.045, .27], [.083, .19], [.115, .235], [.155, .15], [.185, .115]];
  for (const [x, tall] of pines) pine(g, x * width, (bankAt(x, phone) + .02) * height, tall * height, needles, edge, toward(x * width));
  for (const { x, y, tall, seed } of trees(stage)) broadleaf(g, x, y, tall, seed, toward(x), hour);
  slope(g, laneAt, frontColour, 3, 50, stage, hour);

  const lit = .35 + .65 * light, petals = season === 'Spring' ? ['#ffd84a', '#fff2b8'] : season === 'Summer' ? ['#e58ad0', '#fff6e8', '#ff7a50'] : null;
  const water = g.createLinearGradient(0, shore(stage), 0, nearShore(stage));
  water.addColorStop(0, css(blend(sky[2], sky[1], .12)));
  water.addColorStop(1, css(blend(blend(sky[1], sky[0], .35), rgb('#3b2d62'), .25)));
  return {
    sky: above.canvas, bank: below.canvas, bankTop, water, orb,
    grass: [css(blend(frontColour, blend(low, SNOW, cover), .35 * lit)), css(blend(frontColour, near, .5 * lit))],
    petals: petals && petals.map((petal) => css(blend(frontColour, rgb(petal), lit))),
  };
}
function trees({ width, height, phone }: Stage) {
  const right = { x: (phone ? .93 : .955) * width, y: .945 * height, tall: height * (phone ? .2 : .3), seed: 2 };
  return phone ? [right] : [right, { x: .505 * width, y: .925 * height, tall: height * .15, seed: 5 }];
}
/** The highest twig of each near tree that is still on the page. */
export function treetops(stage: Stage) {
  return trees(stage).map(({ x, y, tall, seed }) => {
    const [tx, ty] = boughs(seed).tips.filter(([tip]) => x + tip * tall < stage.width - 24).reduce((top, tip) => tip[1] < top[1] ? tip : top);
    return { x: x + tx * tall, y: y + ty * tall };
  });
}
