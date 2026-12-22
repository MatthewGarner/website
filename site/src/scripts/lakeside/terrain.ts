import { EYE, type Stage } from './stage';
import { LOOKS, dayPassed, moonPhase, nightPassed, type Hour } from './hour';
import { SNOW, TAU, blend, clamp, css, disc, mix, rgb, sequence, sheet, smooth, type Pen, type RGB } from './paint';

/* The fells are a real height field, so light rakes across them as the hour changes.
   Every slow step is a generator: the scene runs it a few milliseconds at a time. */
export type Job<T = void> = Generator<undefined, T, undefined>;

const shuffled = new Uint8Array(512);
{
  const next = sequence(1337);
  const order = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (let i = 0; i < 512; i++) shuffled[i] = order[i & 255];
}
function corner(ix: number, iy: number, dx: number, dy: number) {
  const angle = shuffled[shuffled[ix & 255] + (iy & 255)] * .0245437;
  return Math.cos(angle) * dx + Math.sin(angle) * dy;
}
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), u = x - ix, v = y - iy;
  const a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10);
  return mix(
    mix(corner(ix, iy, u, v), corner(ix + 1, iy, u - 1, v), a),
    mix(corner(ix, iy + 1, u, v - 1), corner(ix + 1, iy + 1, u - 1, v - 1), a), b);
}
function ridges(x: number, y: number) {
  let sum = 0, weight = .55, previous = 1;
  for (let octave = 0; octave < 5; octave++) {
    let ridge = 1 - Math.abs(noise(x, y)) * 2;
    ridge *= ridge;
    sum += ridge * weight * previous;
    previous = ridge;
    weight *= .5;
    x = x * 2.03 + 11.3;
    y = y * 2.03 + 4.7;
  }
  return sum;
}
/** Peaks as [across, away, height, breadth]. The lake lies along the valley between them. */
const PEAKS = [[.5, 5.2, .98, 1.15], [1.55, 4.3, .84, 1], [2.35, 3.1, .76, .95], [-.75, 5.6, .66, 1.1], [-1.75, 3.9, .5, 1], [-1.75, 2.5, .29, .62], [3.6, 4.6, 1.1, 1.2], [-3.5, 4.6, .66, 1.3], [1.35, 2.35, .27, .5]];
const NEAREST = .5, FURTHEST = 8.5;
function heightAt(x: number, z: number) {
  let h = 0;
  for (const [px, pz, high, broad] of PEAKS) {
    const dx = x - px, dz = (z - pz) * 1.05;
    const e = high * Math.exp(-Math.pow(Math.sqrt(dx * dx + dz * dz) / broad, 1.72) * 1.75);
    h = h > e ? h + e * e / (h + e + .001) * .35 : e + h * h / (h + e + .001) * .35;
  }
  const middle = .1 * Math.sin(z * 1.15 + .4) + .06 * z - .12;
  const breadth = .62 * smooth(.05, 1.1, z) * smooth(3.55, 2.4, z) + .02;
  const away = Math.abs(x - middle);
  const bank = smooth(breadth, breadth + 1.05, away);
  const rough = ridges(x * 1.15 + 3.1, z * 1.15 + 1.7) - .42;
  h = h * (.84 + .52 * bank * rough) + rough * .075 * bank;
  return (h + .035) * mix(.05, 1, bank) - .055 * (1 - smooth(breadth * .86, breadth * 1.12, away));
}

const LOW = 0, ROCK = 1, HIGH = 2, SNOWY = 3, WATER = 9;
export interface Land {
  columns: number; rows: number;
  /** Half the width seen at a distance of one unit. */
  spread: number;
  height: Float32Array; away: Float32Array;
  nx: Float32Array; ny: Float32Array; nz: Float32Array;
  /** The steepest skyline to the left and right of each point, for cast shadows. */
  leftSky: Float32Array; rightSky: Float32Array;
  ground: Uint8Array;
  light: Float32Array; fog: Float32Array;
  seen: Uint8Array;
  trees: { x: number; z: number; h: number; size: number }[];
  walls: [number, number, number][][];
  house?: { x: number; z: number; h: number; chimney?: [number, number] };
}
/** The land as seen by each pixel, at one resolution, with a spare canvas to repaint behind. */
export interface View { scale: number; width: number; height: number; top: number; row: Float32Array; canvas: HTMLCanvasElement; spare: HTMLCanvasElement }

export function* survey(stage: Stage): Job<Land> {
  const columns = stage.phone ? 400 : 760, rows = stage.phone ? 220 : 300, count = columns * rows;
  const spread = stage.width / 2 / stage.focal * 1.08;
  const field = () => new Float32Array(count);
  const land: Land = {
    columns, rows, spread, height: field(), away: new Float32Array(rows), nx: field(), ny: field(), nz: field(),
    leftSky: field(), rightSky: field(), ground: new Uint8Array(count), light: field(), fog: field(), seen: new Uint8Array(count), trees: [], walls: [],
  };
  const { height: h, away, nx, ny, nz, leftSky, rightSky, ground } = land;
  for (let j = 0; j < rows; j++) {
    const z = away[j] = NEAREST * Math.pow(FURTHEST / NEAREST, Math.pow(j / (rows - 1), 1.05));
    for (let i = 0; i < columns; i++) h[j * columns + i] = heightAt((i / (columns - 1) * 2 - 1) * spread * z, z);
    if (j % 3 === 2) yield;
  }
  for (let j = 0; j < rows; j++) {
    const z = away[j], step = 2 * spread * z / (columns - 1), before = Math.max(0, j - 1), after = Math.min(rows - 1, j + 1);
    for (let i = 0; i < columns; i++) {
      const k = j * columns + i, left = Math.max(0, i - 1), right = Math.min(columns - 1, i + 1);
      const gx = (h[j * columns + right] - h[j * columns + left]) / ((right - left) * step);
      const gz = (h[after * columns + i] - h[before * columns + i]) / (away[after] - away[before]);
      const unit = 1 / Math.hypot(gx, 1, gz);
      nx[k] = -gx * unit; ny[k] = unit; nz[k] = -gz * unit;
      let toLeft = 0, toRight = 0;
      for (let s = 2, stride = 2; s < 180; stride = Math.ceil(stride * 1.22), s += stride) {
        if (i - s >= 0) toLeft = Math.max(toLeft, (h[k - s] - h[k]) / (s * step));
        if (i + s < columns) toRight = Math.max(toRight, (h[k + s] - h[k]) / (s * step));
      }
      leftSky[k] = toLeft; rightSky[k] = toRight;
      const patch = noise((i / (columns - 1) * 2 - 1) * spread * z * 5, z * 5);
      ground[k] = h[k] < 0 ? WATER : unit < .62 + patch * .12 ? ROCK : h[k] + patch * .13 > .3 ? HIGH : LOW;
    }
    if (j % 3 === 2) yield;
  }
  return land;
}

/** Column by column, nearest first: which piece of ground does each pixel see? */
export function* look(land: Land, stage: Stage, scale: number): Job<View> {
  const { columns, rows, spread, height: h, away, seen } = land;
  const width = Math.round(stage.width * scale), top = Math.floor(stage.height * .36), tall = Math.round((stage.height - top) * scale);
  const row = new Float32Array(width * tall).fill(-1);
  for (let c = 0; c < width; c++) {
    const across = ((c + .5) / width * stage.width - stage.width / 2) / stage.focal;
    const at = (across / spread + 1) / 2 * (columns - 1), i = Math.min(columns - 2, Math.floor(at)), f = at - i;
    let skyline = tall, previous = 0;
    for (let j = 0; j < rows; j++) {
      const k = j * columns + i;
      const ground = Math.max(0, h[k] * (1 - f) + h[k + 1] * f);
      const y = (stage.horizon - (ground - EYE) / away[j] * stage.focal - top) * scale;
      if (y < skyline) {
        const reach = Math.max(0, Math.ceil(y)), run = previous - y;
        for (let q = skyline - 1; q >= reach; q--) row[q * width + c] = j ? j - 1 + clamp(run > 0 ? (previous - q) / run : 1) : 0;
        skyline = reach;
        if (j) seen[k] = seen[k + 1] = 1;
      }
      previous = y;
    }
    if (c % 24 === 23) yield;
  }
  return { scale, width, height: tall, top, row, canvas: sheet(width, tall).canvas, spare: sheet(width, tall).canvas };
}

/** Woods, dry-stone walls and a farmhouse, placed where the ground allows. */
export function* settle(land: Land, stage: Stage): Job {
  const next = sequence(99), limit = stage.phone ? 420 : 900;
  for (let i = 0; i < 5200 && land.trees.length < limit; i++) {
    if (i % 160 === 159) yield;
    const z = mix(1.25, 4.2, Math.pow(next(), .8)), x = (next() * 2 - 1) * land.spread * z, h = heightAt(x, z);
    if (h < .012 || h > .3 || noise(x * 2.1 + 8, z * 2.1) < .02 + h * .5) continue;
    land.trees.push({ x, z, h, size: next() * .5 + .75 });
  }
  land.trees.sort((a, b) => b.z - a.z);
  for (const [x0, z0, x1, z1] of [[.95, 1.75, 2.4, 3.2], [-.9, 2.05, -1.75, 3.7], [-1.3, 2.3, -.35, 3.3], [1.2, 2, .72, 3.6]]) {
    land.walls.push(Array.from({ length: 91 }, (_, i) => {
      const x = mix(x0, x1, i / 90) + Math.sin(i / 90 * 7 + x0) * .05, z = mix(z0, z1, i / 90);
      return [x, z, heightAt(x, z)];
    }));
  }
  if (stage.phone) return;
  for (let z = 1.6; z < 2.5; z += .03) for (let x = .3; x < 1.1; x += .02) {
    const h = heightAt(x, z);
    if (h > .012 && h < .035 && (!land.house || z < land.house.z)) land.house = { x, z, h };
  }
}

const STONE = rgb('#cdbfd6'), SHADES = 256;
/** Light the ground for this hour, then paint one view of it. */
export function* illuminate(land: Land, view: View, hour: Hour, stage: Stage): Job {
  const { columns, rows, spread, height: h, away, nx, ny, nz, leftSky, rightSky, ground, light: lit, fog } = land;
  const { minutes, season, weather, altitude, light, glow, sky } = hour, look = LOOKS[season];
  const day = minutes > look.rise - 20 && minutes < look.set + 20;
  const side = (clamp(day ? dayPassed(minutes, season) : nightPassed(minutes, season)) - .5) * 2;
  const elevation = day ? mix(.09, 1, Math.max(0, altitude) * look.peak) : .55;
  const lx = side * Math.cos(elevation) * .93, ly = Math.sin(elevation), lz = -Math.sqrt(Math.max(0, 1 - lx * lx - ly * ly));
  const slope = Math.tan(elevation) / Math.max(.25, Math.abs(side)), skyline = side < 0 ? leftSky : rightSky;
  const mist = weather === 'Mist' ? 1 : weather === 'Rain' ? .35 : weather === 'Snow' ? .5 : .12 + .3 * glow;
  const haze = weather === 'Mist' ? .34 : weather === 'Clear' ? .085 : .17;
  const flat = weather === 'Clear' ? 0 : weather === 'Mist' ? .3 : .55;
  const settling = weather === 'Mist' ? 6 : 13;
  for (let j = 0; j < rows; j++) {
    const z = away[j], clear = Math.exp(-Math.max(0, z - 1.1) * haze), near = smooth(.95, 2.2, z);
    for (let i = 0; i < columns; i++) {
      const k = j * columns + i, facing = Math.max(0, nx[k] * lx + ny[k] * ly + nz[k] * lz);
      const open = smooth(skyline[k] - .05, skyline[k] + .09, slope);
      const direct = .2 * ny[k] + .1 + .95 * facing * (.13 + .87 * open);
      lit[k] = mix(direct, .33 + .32 * ny[k] * (.6 + .4 * facing), flat);
      fog[k] = 1 - clear * (1 - mist * Math.exp(-Math.max(0, h[k]) * settling) * near * .82);
    }
    if (j % 24 === 23) yield;
  }
  // Colour ramps run from violet shadow to seasonal light.
  const shadow = blend(blend(rgb('#17132b'), rgb('#594a8d'), light), rgb('#4a3269'), glow * .7);
  const moonlight = .1 + .24 * (1 - Math.cos(moonPhase() * TAU)) / 2;
  const ramps = new Uint8Array(4 * SHADES * 3);
  [look.low, STONE, look.high, SNOW].forEach((base, m) => {
    const warm = blend(blend(base, rgb('#ff9c5e'), glow * .5), rgb('#fff2d0'), light * .12);
    const colour = blend(blend(shadow, rgb('#8b93cc'), moonlight), warm, smooth(-.12, .1, altitude));
    const dark = m === SNOWY ? blend(shadow, colour, .3) : shadow, middle = blend(shadow, colour, .52);
    for (let i = 0; i < SHADES; i++) {
      // Six soft steps, like the flat inks of a printed poster.
      const value = i / (SHADES - 1), band = Math.floor(value * 6);
      const t = mix(value, clamp((band + smooth(.3, .7, value * 6 - band)) / 6), .72);
      const shade = t < .45 ? blend(dark, middle, t / .45) : blend(middle, blend(colour, [255, 250, 235], Math.max(0, t - .85) * .8), (t - .45) / .55);
      ramps.set(shade, (m * SHADES + i) * 3);
    }
  });
  const far = blend(sky[2], sky[1], .25), g = view.spare.getContext('2d')!;
  const image = g.createImageData(view.width, view.height), pixels = new Uint32Array(image.data.buffer);
  const snowline = weather === 'Snow' ? -.05 : look.snowline;
  let random = 7;
  for (let x = 0; x < view.width; x++) {
    const across = ((x + .5) / view.width * stage.width - stage.width / 2) / stage.focal;
    const at = (across / spread + 1) / 2 * (columns - 1), i = Math.min(columns - 2, Math.floor(at)), f = at - i;
    for (let y = view.height - 1; y >= 0; y--) {
      const r = view.row[y * view.width + x];
      if (r < 0) break;
      const j = Math.min(rows - 2, Math.floor(r)), v = r - j, k = j * columns + i, l = k + columns;
      const a = (1 - f) * (1 - v), b = f * (1 - v), c = (1 - f) * v, d = f * v;
      const high = h[k] * a + h[k + 1] * b + h[l] * c + h[l + 1] * d;
      if (high <= 0) continue;
      const brightness = lit[k] * a + lit[k + 1] * b + lit[l] * c + lit[l + 1] * d;
      const veil = fog[k] * a + fog[k + 1] * b + fog[l] * c + fog[l + 1] * d;
      const level = ny[k] * a + ny[k + 1] * b + ny[l] * c + ny[l + 1] * d;
      random = (random * 1103515245 + 12345) & 0x7fffffff;
      const grain = (random >> 12 & 255) / 255 - .5;
      let kind = ground[(v + grain * .6 > .5 ? l : k) + (f + grain * .6 > .5 ? 1 : 0)];
      if (kind === WATER) kind = LOW;
      if (high + grain * .05 > snowline && level > .52 + grain * .12 + .12 * smooth(snowline + .25, snowline, high)) kind = SNOWY;
      const e = (kind * SHADES + (clamp(brightness + grain * .075) * 255 | 0)) * 3, thin = 1 - veil;
      pixels[y * view.width + x] = (clamp(high * 900) * 255 << 24)
        | (ramps[e + 2] * thin + far[2] * veil) << 16 | (ramps[e + 1] * thin + far[1] * veil) << 8 | (ramps[e] * thin + far[0] * veil);
    }
    if (x % 32 === 31) yield;
  }
  g.putImageData(image, 0, 0);
  yield;
  furnish(g, land, view, hour, stage, far);
  [view.canvas, view.spare] = [view.spare, view.canvas];
}

function furnish(g: Pen, land: Land, view: View, { season, weather, light, glow }: Hour, stage: Stage, far: RGB) {
  const { columns, seen, light: lit, fog } = land, { low, snowline, wood: seasonal } = LOOKS[season];
  const place = (x: number, z: number, h: number): [number, number] => [stage.width / 2 + x / z * stage.focal, stage.horizon - (h - EYE) / z * stage.focal];
  /** The grid cell under a feature, or -1 when a nearer hill hides it. */
  const visible = (x: number, z: number) => {
    const j = land.away.findIndex((value) => value >= z), i = Math.round((x / z / land.spread + 1) / 2 * (columns - 1)), k = j * columns + i;
    return j >= 0 && i >= 0 && i < columns && (seen[k] || seen[k - columns] || seen[k + columns]) ? k : -1;
  };
  const wood = blend(blend(rgb('#15122a'), seasonal, .25 + .75 * light), rgb('#5a3460'), glow * .4);
  const leaf = blend(wood, low, light), cap = blend(wood, SNOW, .12 + .88 * light), white = weather === 'Snow' || snowline < 1;
  g.save();
  g.scale(view.scale, view.scale);
  g.translate(0, -view.top);
  for (const wall of land.walls) for (let i = 1; i < wall.length; i++) {
    const [x, z, h] = wall[i], k = visible(x, z);
    if (k < 0 || h < .008) continue;
    g.strokeStyle = css(blend(blend(wood, STONE, .25 + lit[k] * .5), far, fog[k]), .9);
    g.lineWidth = 2.6 / z;
    g.beginPath();
    g.moveTo(...place(...wall[i - 1]));
    g.lineTo(...place(x, z, h));
    g.stroke();
  }
  for (const { x, z, h, size } of land.trees) {
    const k = visible(x, z);
    if (k < 0) continue;
    const [px, py] = place(x, z, h), r = .052 * size / z * stage.focal;
    const colour = blend(blend(wood, leaf, lit[k] * .28), far, fog[k]);
    if (season !== 'Winter' && size < 1) {
      g.fillStyle = css(blend(colour, [0, 0, 0], .12));
      disc(g, px, py - r * .42, r * .42);
      g.fillStyle = css(blend(colour, leaf, .32));
      disc(g, px - r * .1, py - r * .52, r * .34);
      continue;
    }
    g.fillStyle = css(colour);
    g.beginPath(); g.moveTo(px - r * .27, py + 1); g.lineTo(px, py - r * 1.05); g.lineTo(px + r * .27, py + 1); g.fill();
    if (!white) continue;
    g.fillStyle = css(blend(colour, cap, .45));
    g.beginPath(); g.moveTo(px - r * .12, py - r * .5); g.lineTo(px, py - r * 1.05); g.lineTo(px + r * .05, py - r * .5); g.fill();
  }
  const { house } = land;
  if (house && visible(house.x, house.z) >= 0) {
    const [x, y] = place(house.x, house.z, house.h), s = .062 / house.z * stage.focal;
    const render = css(blend(blend(rgb('#6b629a'), rgb('#fffaf0'), .15 + .85 * light), rgb('#ffb58a'), glow * .35));
    house.chimney = [x + s * .74, y - s * 1.02];
    g.fillStyle = render;
    g.fillRect(x - s, y - s * .6, s * 2, s * .66);
    g.fillStyle = css(blend(wood, [70, 60, 90], .4));
    g.beginPath(); g.moveTo(x - s * 1.1, y - s * .56); g.lineTo(x - s * .85, y - s * .98); g.lineTo(x + s * .85, y - s * .98); g.lineTo(x + s * 1.1, y - s * .56); g.fill();
    g.fillStyle = render;
    g.fillRect(x + s * .64, y - s * 1.1, s * .2, s * .3);
    // Somebody is home after dark.
    g.fillStyle = light < .6 ? '#ffd873' : css(wood);
    for (const at of [-.65, -.1, .45]) g.fillRect(x + s * at, y - s * .42, s * .2, s * .22);
  }
  g.restore();
}
