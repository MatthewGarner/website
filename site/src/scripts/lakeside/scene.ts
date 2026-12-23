import { hourAt, minutesOf, seasonOf, starlight, LOOKS, SEASONS, WEATHERS, type Hour, type Season, type Weather } from './hour';
import { CREAM, SNOW, TAU, blend, clamp, css, disc, mix, rgb, sheet, smooth, spot, type RGB } from './paint';
import { Robin, type Perch } from './robin';
import { CLOUD_BASE, aurora, bankAt, cloudscape, laneAt, milecastle, paintLayers, sheep, starfield, treetops, type Cloud, type Layers } from './scenery';
import { departures } from './departure';
import { drawVisitors, pageOf, visitorsIn } from './visitors';
import { moonPath, nearShore, shore, type Box, type Stage } from './stage';
import { illuminate, look, settle, survey, type Job, type Land, type View } from './terrain';

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const scene = find('[data-lakeside]'), canvas = find<HTMLCanvasElement>('[data-lakeside-land]'), perchCanvas = find<HTMLCanvasElement>('[data-lakeside-robin]');
const controls = find('[data-lakeside-controls]'), clock = find<HTMLInputElement>('[data-lakeside-time]'), clockFace = find('[data-lakeside-clock]');
const seasonButton = find<HTMLButtonElement>('[data-lakeside-season]'), weatherButton = find<HTMLButtonElement>('[data-lakeside-weather]');
const nowButton = find<HTMLButtonElement>('[data-lakeside-now]'), pauseButton = find<HTMLButtonElement>('[data-lakeside-pause]');
const visitorLine = find('[data-lakeside-visitors]');
const intro = find('.intro'), introCopy = find('.intro-copy');
const lines = [...document.querySelectorAll<HTMLElement>('.headline-line')];
const g = canvas.getContext('2d')!, robinPen = perchCanvas.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

let stage: Stage, hour: Hour, layers: Layers, clouds: Cloud[], stars: HTMLCanvasElement;
let land: Land | undefined, view: View | undefined, coarse: View | undefined, fine: View | undefined;
let season: Season = seasonOf(new Date()), weather: Weather = 'Clear', minutes = minutesOf(new Date());
/** Following the reader's own clock, and seconds left of the sweep back to it. */
let live = true, returning = 0;
let grabbed: 'sun' | 'moon' | undefined;
let paused = false, visible = true, frame = 0, previous = 0;
let t = 0;

// ---- slow work, a few milliseconds a frame

let jobs: Job[] = [], painted = '', wanted = '', shown = '', movedAt = 0, landedAt = 0;
const moment = () => [Math.round(minutes / 2), season, weather].join();
function work(budget: number) {
  const end = performance.now() + budget;
  while (jobs.length && performance.now() < end) if (jobs[0].next().done) jobs.shift();
}
function* open(): Job {
  const ground = yield* survey(stage);
  coarse = yield* look(ground, stage, Math.min(1, (stage.phone ? 390 : 620) / stage.width));
  yield* settle(ground, stage);
  wanted = shown = moment();
  yield* illuminate(ground, coarse, hour, stage);
  land = ground;
  view = coarse;
  landedAt = t;
  yield* sharpen();
}
function* sharpen(): Job {
  if (!land || !coarse) return;
  if (!fine) {
    const scale = Math.min(stage.phone ? 1.7 : 1.5, Math.max(1, devicePixelRatio || 1));
    fine = scale <= coarse.scale + .2 ? coarse : yield* look(land, stage, scale);
  }
  const started = moment();
  yield* illuminate(land, fine, hour, stage);
  if (started === moment()) { view = fine; shown = started; } else movedAt = performance.now();
}
/** While the hour is being dragged, light a coarse view at once and sharpen it when things settle. */
function relight(now: number) {
  if (!land || !coarse || shown === painted) return;
  if (movedAt) {
    if (wanted !== painted) {
      wanted = painted;
      for (const job = illuminate(land, coarse, hour, stage); !job.next().done;);
      view = coarse;
    }
    if (now - movedAt < 220) return;
    movedAt = now;
  }
  jobs.push(sharpen());
}

// ---- size and shape

let ratioCap = 2, flock: { x: number; y: number; facing: number; hop: number }[] = [];
let blades: { x: number; y: number; tall: number }[] = [], flakes: [number, number, number][] = [];
let shade: ReturnType<typeof sheet>;
const shadow = spot(64, [48, 34, 92], .38, 5);
let mist: HTMLCanvasElement, mistFor = '';

function boxOf(element: Element): Box {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return { left, top: top + scrollY, right, bottom: bottom + scrollY };
}
function measure() {
  // The stylesheet's estimate is right unless the reader's own text size stretches the masthead.
  const foot = Math.round(boxOf(intro).bottom);
  if (Math.abs(foot - scene.offsetHeight) > 1) scene.style.height = `${foot}px`;
  const width = scene.clientWidth, height = scene.clientHeight, phone = width <= 760;
  const headline = boxOf(lines[0]), last = boxOf(lines[lines.length - 1]), copy = boxOf(introCopy);
  headline.bottom = last.bottom;
  headline.right = last.right;
  stage = {
    width, height, phone, headline, copy, ratio: Math.min(ratioCap, devicePixelRatio || 1), focal: height * (phone ? .8 : .92),
    horizon: Math.max(.7 * height, phone ? copy.bottom + height * .13 : headline.bottom + height * .075),
  };
  sheet(width, height, stage.ratio, canvas);
}
function arrange() {
  measure();
  const { width, height, phone } = stage;
  jobs = [open()];
  land = view = coarse = fine = undefined;
  painted = shown = wanted = '';
  stars = starfield(stage);
  clouds = cloudscape(stage);
  shade = sheet(Math.ceil(width / 4), Math.ceil(height / 4));
  flock = (phone ? [[.3, .905], [.44, .925], [.52, .9], [.68, .915]] : [[.27, .91], [.31, .925], [.39, .905], [.425, .92], [.62, .888], [.655, .902], [.89, .888]])
    .map(([x, y], i) => ({ x: x * width, y: y * height, facing: i % 2 ? -1 : 1, hop: 0 }));
  flakes = Array.from({ length: phone ? 80 : 200 }, () => [Math.random(), Math.random(), Math.random()]);
  blades = Array.from({ length: phone ? 80 : 210 }, (_, i) => {
    const x = (i * .6180339) % 1.04 - .02;
    return { x: x * width, y: (laneAt(x) + .014 + (i % 5) * .009) * height, tall: height * (.013 + (i % 6) * .004) };
  });
  sheet(ROOM, ROOM, Math.min(2, devicePixelRatio || 1), perchCanvas);
  robin = undefined;
  arrival = 2;
}

// ---- the robin

const ROOM = 104, FOOT = 72;
let robin: Robin | undefined, arrival = 2, away = false;
const pointer = { x: -999, y: -999 };

/** Letters with a flat place to stand, and how far along each it is. */
const LEDGES: Record<string, number> = { A: .5, f: .55, h: .24, I: .5, b: .24, k: .24 };
function perches(): Perch[] {
  const { width, height, phone } = stage, places: Perch[] = [], size = phone ? 25 : 32;
  const { font, fontSize } = getComputedStyle(lines[0]);
  g.save();
  g.font = font || `700 ${fontSize} Oswald, sans-serif`;
  lines.forEach((line, i) => {
    // A lower line only has headroom where it runs on past the line above.
    const overhang = i ? boxOf(lines[i - 1].querySelector('.headline-letter:last-child')!).right + size * .8 : 0;
    for (const letter of line.querySelectorAll<HTMLElement>('.headline-letter')) {
      const along = LEDGES[letter.dataset.letter!];
      if (!along) continue;
      const box = boxOf(letter), glyph = g.measureText(letter.dataset.letter!), x = mix(box.left, box.right, along);
      const baseline = (box.top + box.bottom + glyph.fontBoundingBoxAscent - glyph.fontBoundingBoxDescent) / 2;
      if (x > overhang) places.push({ kind: 'letter', x, y: baseline - glyph.actualBoundingBoxAscent, size });
    }
  });
  g.restore();
  for (const { x, y } of treetops(stage)) places.push({ kind: 'twig', x, y: y + 2, size: size * .72 });
  const castle = milecastle(stage), wall = phone ? .6 : .82;
  places.push({ kind: 'wall', x: castle.x + castle.size * .56, y: castle.y - castle.size * 1.25, size: size * .6 });
  places.push({ kind: 'wall', x: wall * width, y: bankAt(wall, phone) * height + 2 - height * .0235, size: size * .6 });
  for (const at of phone ? [.5] : [.2, .46, .78]) places.push({ kind: 'grass', x: at * width, y: (laneAt(at) + .016) * height, size: size * .85 });
  const seat = flock[phone ? 1 : 2];
  places.push({ kind: 'sheep', x: seat.x, y: seat.y - height * .0175 * 1.02, size: size * .5, sheep: flock.indexOf(seat) });
  return places;
}
function visitRobin(seconds: number) {
  if (away) return;
  if (!robin) {
    // Let the headline settle into place first, then arrive.
    if (moving() && (arrival -= seconds) > 0) return;
    const places = perches(), first = places.filter(({ kind }) => kind === 'letter')[2] ?? places[0];
    robin = new Robin();
    if (moving()) robin.enter(stage.width + 60, stage.height * .2, first);
    else robin.sit(first);
    perchCanvas.hidden = false;
  }
  if (moving()) {
    robin.move(seconds, pointer, perches);
    if (!robin.flying && robin.perch?.sheep !== undefined && flock[robin.perch.sheep].hop > 0) robin.leave(perches(), robin);
  }
  robin.draw(robinPen, t, hour.light, ROOM / 2, FOOT);
  perchCanvas.style.transform = `translate(${(robin.x - ROOM / 2).toFixed(1)}px, ${(robin.y - FOOT).toFixed(1)}px)`;
  scene.dataset.robin = robin.flying ? 'flying' : robin.perch!.kind;
}

// ---- the birds of the week

let here = visitorsIn(season), seen: ReturnType<typeof drawVisitors> = [], announced = '';
/** Says who is about, with a way to read about each bird. Pictures alone would leave some readers out. */
function introduce() {
  here = visitorsIn(season);
  const current = season === seasonOf(new Date()), key = `${current}${season}${here.map(({ slug }) => slug)}`;
  if (key === announced) return;
  announced = key;
  visitorLine.replaceChildren(...here.length ? [current ? 'Here this week: ' : `Here in ${season.toLowerCase()}: `] : [], ...here.flatMap(({ slug, name }, i) => {
    const link = Object.assign(document.createElement('a'), { href: pageOf(slug), textContent: name });
    return i ? [i === here.length - 1 ? ' and ' : ', ', link] : [link];
  }));
}
const birdAt = (x: number, y: number, reach: number) => seen.find((bird) => Math.hypot(x - bird.x, y - bird.y) < reach);

// ---- one frame

const RAINBOW = ['#7a3fd0', '#4a62e0', '#3fb0d8', '#6fce6a', '#f2dc55', '#f79a3c', '#ee5540'].map(rgb);
const LOOSE_LEAVES: Partial<Record<Season, RGB[]>> = { Autumn: ['#e27a35', '#ffb857'].map(rgb), Spring: ['#f2b0c2', '#ffdfe4'].map(rgb) };
let meteor: { x: number; y: number; age: number } | undefined;

function drawSky(seconds: number, wind: number) {
  const { width, height, horizon, phone, headline, copy } = stage, { light, glow, altitude } = hour, dark = starlight(hour);
  g.fillStyle = css(hour.sky[2]);
  g.fillRect(0, horizon, width, height * .06);
  g.drawImage(layers.sky, 0, 0, width, horizon + 4);
  if (dark > .01) {
    for (let i = 0; i < (phone ? 12 : 22); i++) {
      const x = (i * .6180339 % 1) * width, y = (i * .7548776 % 1) * horizon * .85;
      // Bright stars keep clear of the words.
      if (y < headline.bottom && x < headline.right + 10 || x > copy.left - 10 && x < copy.right && y > copy.top && y < copy.bottom + 6) continue;
      g.fillStyle = css(CREAM, dark * Math.pow(.5 + .5 * Math.sin(t * 1.7 + i * 2.1), 3) * .9);
      g.fillRect(x - 1, y - 1, 2.2, 2.2);
    }
    if (season === 'Winter' || season === 'Autumn') aurora(g, t, dark * (season === 'Winter' ? 1 : .6), stage);
  }
  if (dark > .4 && !meteor && Math.random() < seconds * .07) meteor = { x: mix(.2, .9, Math.random()) * width, y: mix(.05, .3, Math.random()) * height, age: 0 };
  if (meteor) {
    meteor.age += seconds * 1.5;
    const x = meteor.x - meteor.age * width * .22, y = meteor.y + meteor.age * height * .13, tail = width * .09;
    const streak = g.createLinearGradient(x, y, x + tail, y - tail * .5);
    streak.addColorStop(0, css(CREAM, Math.max(0, Math.sin(Math.PI * meteor.age))));
    streak.addColorStop(1, css(CREAM, 0));
    g.strokeStyle = streak;
    g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + tail, y - tail * .5); g.stroke();
    if (meteor.age > 1) meteor = undefined;
  }
  g.globalAlpha = weather === 'Clear' ? .35 + .6 * light + .25 * glow * (1 - light) : .9;
  for (const cloud of clouds) {
    cloud.x += cloud.speed * seconds * wind;
    if (cloud.x > 1.25) cloud.x = -.25;
    g.drawImage(cloud.canvas!, cloud.x * width - cloud.width / 2, cloud.y * horizon - cloud.height * CLOUD_BASE, cloud.width, cloud.height);
  }
  g.globalAlpha = 1;
  if (weather === 'Rain' && altitude > .02 && layers.orb) {
    // A rainbow stands opposite the sun.
    const strength = .31 * smooth(.02, .15, altitude) * (.75 + .25 * Math.sin(t * .3)), radius = Math.max(width * .36, height * .5);
    g.lineWidth = radius * .019;
    RAINBOW.forEach((colour, i) => {
      g.strokeStyle = css(colour, strength);
      g.beginPath(); g.arc(width - layers.orb!.x, horizon + height * .12, radius + i * radius * .0165, Math.PI, 0); g.stroke();
    });
  }
}

function drawWater(shown: number) {
  const { width, height, phone } = stage, { light, altitude } = hour, top = shore(stage), foot = nearShore(stage);
  g.fillStyle = layers.water;
  g.fillRect(0, top - 3, width, height - top);
  if (view) {
    // The same fells upside down, broken by ripples.
    const rough = { Clear: 1, Snow: 1, Mist: .35, Rain: 2.2 }[weather], strip = phone ? 3 : 3.2;
    for (let y = top; y < foot; y += strip) {
      const depth = y - top, source = top - depth * 1.06 - 2;
      if (source < view.top + 2) break;
      const sway = (Math.sin(y * .55 + t * 1.5) + Math.sin(y * .21 - t * .9) * 1.4) * (.3 + depth * .035) * rough;
      g.globalAlpha = (.82 - .4 * depth / (foot - top)) * shown;
      g.drawImage(view.canvas, 0, (source - view.top) * view.scale, view.width, strip * view.scale, sway, y, width, strip + .4);
    }
    g.globalAlpha = 1;
  }
  const { orb } = layers;
  if (orb && weather !== 'Rain') {
    const colour = orb.moon ? rgb('#e9e4ff') : blend(rgb('#ff9a5c'), rgb('#fff8dc'), smooth(.1, .6, altitude));
    const low = smooth(.9, .1, Math.max(0, altitude)), strength = weather === 'Clear' ? 1 : .5;
    for (let i = 0; i < (phone ? 32 : 56); i++) {
      const u = (i * .618) % 1, spread = 6 + u * 46;
      const alpha = Math.pow(.5 + .5 * Math.sin(t * (1.2 + u) + i * 2.4), 1.2) * (.35 + .5 * low) * strength;
      if (alpha < .03) continue;
      g.fillStyle = css(colour, alpha);
      g.fillRect(orb.x + Math.sin(i * 7.1) * spread * (.8 + low * .4) - spread * .3, top + 2 + u * (foot - top), spread * (.3 + .5 * ((i * 3) % 5) / 5), 1.2 + u * 1.6);
    }
  }
  g.fillStyle = css(CREAM, .1 + .12 * light);
  for (let i = 0; i < (phone ? 14 : 28); i++) {
    const u = (i * .755) % 1;
    g.fillRect(((i * .618 + t * .003) % 1) * width, top + 3 + u * (foot - top), 14 + u * 50, 1);
  }
}

function drawFells(shown: number) {
  const { width, height, horizon, phone } = stage, { light, glow, sky } = hour, top = shore(stage);
  if (view && coarse) {
    g.globalAlpha = shown;
    g.drawImage(view.canvas, 0, view.top, width, view.height / view.scale);
    g.globalAlpha = 1;
    if (light > .4 && weather === 'Clear') {
      // Cloud shadows wander over the fells, kept to the land by its own outline.
      const { canvas: small, g: pen } = shade, k = small.width / width, radius = Math.max(width, height * .7) * .13;
      pen.globalCompositeOperation = 'source-over';
      pen.clearRect(0, 0, small.width, small.height);
      for (let i = 0; i < 4; i++) {
        const x = ((i * .31 + t * .007) % 1.5 - .25) * width, y = horizon - height * (.03 + (i % 3) * .06);
        pen.drawImage(shadow, (x - radius) * k, (y - radius * .32) * k, radius * 2 * k, radius * .64 * k);
      }
      pen.globalCompositeOperation = 'destination-in';
      pen.drawImage(coarse.canvas, 0, coarse.top * k, width * k, coarse.height / coarse.scale * k);
      g.drawImage(small, 0, 0, small.width, (top - 2) * k, 0, 0, width, top - 2);
    }
    const chimney = land?.house?.chimney;
    if (chimney) for (let i = 0; i < 6; i++) {
      const u = (i / 6 + t * .06) % 1;
      g.fillStyle = css(blend(sky[2], CREAM, .5), .4 * (1 - u) * Math.min(1, u * 6));
      disc(g, chimney[0] + u * u * 36 + Math.sin(u * 8 + i) * 2, chimney[1] - u * 30, 1.4 + u * 6);
    }
  }
  if (weather === 'Mist' || glow > .4 && weather === 'Clear') {
    if (mistFor !== painted) { mist = spot(96, blend(sky[2], CREAM, .45), 1); mistFor = painted; }
    const radius = Math.max(width, height * .7) * .3;
    g.globalAlpha = weather === 'Mist' ? .6 : .15 * glow;
    for (let i = 0; i < 6; i++) g.drawImage(mist, ((i * .23 + t * .004 * (1 + i % 2)) % 1.5 - .25) * width - radius, top + (i - 3.4) * height * .014 - radius * .075, radius * 2, radius * .15);
    g.globalAlpha = 1;
  }
  if (light > .35 && weather !== 'Snow') {
    // Geese, in a loose V.
    const wing = height * (phone ? .008 : .011);
    g.strokeStyle = 'rgba(44,32,64,.7)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const x = ((t * .011 + .5 + i * (phone ? .03 : .013)) % 1.3 - .15) * width, beat = Math.sin(t * 5 + i * .8) * height * .0055;
      const y = horizon * (.82 + Math.abs(i - 3) * .012 + .03 * Math.sin(t * .1)) + Math.sin(t * 1.3 + i) * 2;
      g.moveTo(x - wing, y - beat);
      g.quadraticCurveTo(x - wing * .35, y - wing * .35, x, y);
      g.quadraticCurveTo(x + wing * .35, y - wing * .35, x + wing, y - beat);
    }
    g.stroke();
  }
}

function drawBank(seconds: number, wind: number) {
  const { width, height, phone } = stage;
  g.drawImage(layers.bank, 0, layers.bankTop, width, height - layers.bankTop);
  flock.forEach((one, i) => {
    one.hop = Math.max(0, one.hop - seconds * 1.9);
    const size = height * .0175;
    sheep(g, one.x, one.y - Math.sin(Math.PI * one.hop) * size * 1.5, size, one.facing, .5 + .5 * Math.sin(t * .35 + i * 2.3) > .35, hour);
  });
  const lean = (x: number, tall: number) => (.25 + .35 * Math.sin(t * 1.4 * wind - x / width * 9) + (wind - 1) * .4) * tall;
  g.lineWidth = 1.5;
  layers.grass.forEach((colour, shadeOf) => {
    g.strokeStyle = colour;
    g.beginPath();
    blades.forEach(({ x, y, tall }, i) => {
      if (Number(i % 3 > 0) !== shadeOf) return;
      g.moveTo(x, y);
      g.quadraticCurveTo(x, y - tall * .6, x + lean(x, tall), y - tall);
    });
    g.stroke();
  });
  const { petals } = layers;
  if (petals) for (let i = 0; i < blades.length; i += 7) {
    const { x, y, tall } = blades[i];
    g.fillStyle = petals[i % petals.length];
    disc(g, x + lean(x, tall), y - tall, 2.3);
  }
  const loose = LOOSE_LEAVES[season];
  if (loose && weather === 'Clear') for (let i = 0; i < (phone ? 10 : 22); i++) {
    const y = ((i * .7548 + t * .045 * (1 + i % 3 * .3)) % 1) * height;
    if (y < height * .5) continue;
    g.fillStyle = css(loose[i % 2], .85);
    g.beginPath(); g.ellipse(((i * .618 + Math.sin(t * .6 + i) * .02 + t * .012) % 1) * width, y, 3.6, 1.9, t * 1.4 + i, 0, TAU); g.fill();
  }
}
function drawWeather() {
  const { width, height } = stage;
  if (weather === 'Rain') {
    g.strokeStyle = css([225, 225, 250], .26);
    g.lineWidth = 1.1;
    g.beginPath();
    for (const [a, b, c] of flakes) {
      const y = ((b + t * (1.25 + c * .6)) % 1) * height, x = ((a + b * .1 - t * .12) % 1 + 1) % 1 * width, long = height * (.022 + c * .03);
      g.moveTo(x, y);
      g.lineTo(x - long * .16, y + long);
    }
    g.stroke();
  }
  if (weather === 'Snow') for (let depth = 0; depth < 3; depth++) {
    g.fillStyle = css(SNOW, .5 + .2 * depth);
    g.beginPath();
    for (const [a, b, c] of flakes) if (Math.min(2, Math.floor(c * 3)) === depth) {
      const y = ((b + t * (.035 + c * .06)) % 1) * height, x = ((a + Math.sin(t * .5 + b * 20) * .012 + t * .008) % 1) * width, r = .8 + c * 2.3;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, TAU);
    }
    g.fill();
  }
}

function draw(seconds: number, now: number, gap = 16) {
  t += seconds;
  if (live && !grabbed) {
    const present = minutesOf(new Date());
    if (returning > 0 && seconds) {
      returning = Math.max(0, returning - seconds);
      let gap = present - minutes;
      if (Math.abs(gap) > 720) gap -= Math.sign(gap) * 1440;
      minutes = returning ? (minutes + gap * (1 - Math.exp(-seconds * 2.6)) + 1440) % 1440 : present;
    } else { returning = 0; minutes = present; }
    tellTime();
  }
  const key = moment();
  hour = hourAt(minutes, season, weather);
  if (key !== painted) {
    const drifting = !painted || live && !returning && painted.split(',').slice(1).join() === key.split(',').slice(1).join();
    movedAt = drifting ? 0 : now;
    layers = paintLayers(stage, hour, stars, clouds, layers);
    root.style.setProperty('--masthead-ink', hour.inks[0]);
    root.style.setProperty('--intro-ink', hour.inks[1]);
    painted = key;
    introduce();
  }
  // When frames are already slow, small slices would take an age to add up.
  if (jobs.length) work(clamp(gap * .3, stage.phone ? 5 : 7, 40));
  else relight(now);
  // Land fades in when it is first ready; a still picture simply has it.
  const shown = moving() ? clamp((t - landedAt) / .8) : 1, wind = weather === 'Rain' ? 2.6 : 1;
  drawSky(seconds, wind);
  drawWater(shown);
  drawFells(shown);
  drawBank(seconds, wind);
  seen = drawVisitors(g, stage, hour, t, here);
  drawWeather();
  visitRobin(seconds);
  const hovering = layers.orb && Math.hypot(pointer.x - layers.orb.x, pointer.y - layers.orb.y) < layers.orb.radius * 1.8;
  const cursor = grabbed ? 'grabbing' : hovering ? 'grab' : overScene && birdAt(pointer.x, pointer.y, 20) ? 'pointer' : '';
  if (root.style.cursor !== cursor) root.style.cursor = cursor;
  canvas.toggleAttribute('data-drawn', true);
  scene.dataset.ready = view && shown === 1 && !jobs.length && key === painted ? 'settled' : 'drawing';
}

// ---- keeping time

const arriving = () => root.hasAttribute('data-home-arrival');
const moving = () => !paused && !calm.matches;
const unfinished = () => jobs.length > 0 || !!land && moment() !== shown;
const busy = () => !!grabbed || returning > 0 || jobs.length > 0 || !!meteor || !!robin?.flying || flock.some(({ hop }) => hop > 0);
/* Full rate while something is happening, half rate while the valley only breathes.
   A device that cannot keep up is given fewer pixels rather than fewer frames. */
let span = 0, frames = 0, easySeconds = 0, busyAt = 0, retried = false;
function pace(gap: number, quiet: boolean) {
  // A long gap is a sleeping tab, not a slow one. Building the valley is expected to cost a little.
  if (gap > 2000) { span = frames = 0; return; }
  span += gap;
  frames++;
  if (span < 1000 || frames < 3) return;
  const average = span / frames, floor = average > 90 ? 1 : 1.25;
  span = frames = 0;
  if (average > (jobs.length ? 100 : 45) && stage.ratio > floor) {
    easySeconds = 0;
    resample(Math.max(floor, stage.ratio * clamp(Math.sqrt(40 / average), .6, .85)));
  } else if (quiet && average < 38 && ratioCap < 2 && !retried && ++easySeconds > 8) {
    retried = true;
    resample(2);
  }
}
function tick(now: number) {
  frame = 0;
  const gap = now - previous;
  if (arriving()) {
    // The headline typesets first. Build quietly behind it, so the entrance never stutters.
    if (jobs.length) work(4);
    previous = now;
    run();
    return;
  }
  if (busy()) busyAt = now;
  const quiet = now - busyAt > 1200;
  if (gap < (quiet ? 31 : 15)) { run(); return; }
  previous = now;
  if (!moving() && !grabbed && painted === moment() && jobs.length) {
    // A still scene has nothing new to show until the next piece of land is ready.
    const before = view;
    work(24);
    if (jobs.length && view === before) { run(); return; }
  }
  draw(moving() ? Math.min(.1, gap / 1000) : 0, now, gap);
  if (moving()) pace(gap, quiet);
  run();
}
function resample(cap: number) {
  ratioCap = cap;
  stage.ratio = Math.min(cap, devicePixelRatio || 1);
  sheet(stage.width, stage.height, stage.ratio, canvas);
  painted = '';
}
function run() {
  if (!frame && stage && visible && !document.hidden && (moving() || arriving() || unfinished() || !!grabbed)) frame = requestAnimationFrame(tick);
}
/** Something changed. A still scene draws once more; a moving one is already on its way. */
function refresh() {
  if (!stage) return;
  if (!moving()) draw(0, performance.now());
  run();
}

// ---- the reader

function tellTime() {
  const whole = Math.floor(minutes) % 1440, text = `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
  if (clockFace.textContent !== text) {
    clockFace.textContent = text;
    clock.setAttribute('aria-valuetext', text);
    if (document.activeElement !== clock || live) clock.value = String(whole);
  }
  nowButton.toggleAttribute('data-offered', !live || season !== seasonOf(new Date()));
}
function leaveNow() { live = false; returning = 0; movedAt = performance.now(); tellTime(); }
function label(button: HTMLButtonElement, name: string, value: string) {
  button.textContent = value;
  button.setAttribute('aria-label', `${name}: ${value}`);
}
const following = <T>(list: readonly T[], value: T) => list[(list.indexOf(value) + 1) % list.length];

clock.addEventListener('input', () => { minutes = Number(clock.value); leaveNow(); refresh(); });
seasonButton.addEventListener('click', () => { season = following(SEASONS, season); label(seasonButton, 'Season', season); tellTime(); refresh(); });
weatherButton.addEventListener('click', () => { weather = following(WEATHERS, weather); label(weatherButton, 'Weather', weather); refresh(); });
nowButton.addEventListener('click', () => {
  live = true;
  returning = moving() ? 2.5 : 0;
  season = seasonOf(new Date());
  label(seasonButton, 'Season', season);
  // The button is about to go, so leave keyboard readers somewhere sensible.
  if (document.activeElement === nowButton) clock.focus({ preventScroll: true });
  tellTime();
  refresh();
});
pauseButton.addEventListener('click', () => {
  paused = !paused;
  pauseButton.textContent = paused ? 'Play' : 'Pause';
  pauseButton.setAttribute('aria-label', paused ? 'Play the scene' : 'Pause the scene');
  previous = performance.now();
  refresh();
});

function drag(x: number) {
  const { rise, set } = LOOKS[season];
  if (grabbed === 'sun') minutes = (clamp(mix(rise, set, (x / stage.width - .05) / .9), rise - 45, set + 45) + 1440) % 1440;
  else {
    const { from, to } = moonPath(stage.phone);
    minutes = (set + clamp((x / stage.width - from) / (to - from), -.02, 1.02) * (1440 - set + rise)) % 1440;
  }
  leaveNow();
  refresh();
}
let overScene = false;
const inScene = (event: PointerEvent) => {
  pointer.x = event.pageX;
  pointer.y = event.pageY;
  return overScene = stage && event.pageY < stage.height && !(event.target as Element).closest?.('a, button, input');
};
addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button || !inScene(event) || !layers) return;
  const { x, y } = pointer, { orb } = layers;
  if (orb && Math.hypot(x - orb.x, y - orb.y) < Math.max(orb.radius * 2.2, event.pointerType === 'touch' ? 34 : 0)) {
    grabbed = orb.moon ? 'moon' : 'sun';
    root.toggleAttribute('data-scene-drag', true);
    refresh();
    return;
  }
  const sheepish = flock.find((one) => Math.hypot(x - one.x, y - one.y + 8) < 20);
  if (sheepish && moving()) sheepish.hop = 1;
  else if (moving() && starlight(hour) > .3 && y < stage.horizon * .8 && x > stage.headline.right) meteor = { x, y, age: 0 };
}, { passive: true });
addEventListener('pointermove', (event) => {
  inScene(event);
  if (grabbed && event.isPrimary) drag(event.pageX);
}, { passive: true });
// A click rather than a press, so a swipe that starts on a bird still scrolls.
addEventListener('click', (event) => {
  if (event.button || !stage || event.pageY >= stage.height || (event.target as Element).closest?.('a, button, input')) return;
  if (flock.some((one) => Math.hypot(event.pageX - one.x, event.pageY - one.y + 8) < 20)) return;
  const bird = birdAt(event.pageX, event.pageY, 24);
  if (bird) location.assign(pageOf(bird.slug));
});
departures({
  robin: () => robin, ready: moving, light: () => hour.light,
  leave: () => { away = true; perchCanvas.hidden = true; },
  back: () => { away = false; robin = undefined; arrival = .6; run(); },
});
function release(event: PointerEvent) {
  if (event.pointerType === 'touch') pointer.x = pointer.y = -999;
  if (!grabbed || !event.isPrimary) return;
  grabbed = undefined;
  root.removeAttribute('data-scene-drag');
  movedAt = performance.now();
  refresh();
}
addEventListener('pointerup', release, { passive: true });
addEventListener('pointercancel', release, { passive: true });
root.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; });

calm.addEventListener('change', () => { pauseButton.hidden = calm.matches; previous = performance.now(); refresh(); });
document.addEventListener('visibilitychange', run);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(scene);
// A still scene keeps up with the clock too, once a minute.
setInterval(() => { if (!moving() && live && visible && !document.hidden) refresh(); }, 60_000);

/** Printed-paper grain: one small tile, drawn once and repeated by the stylesheet. */
function grain() {
  const { canvas: tile, g: pen } = sheet(180, 180), noise = pen.createImageData(180, 180);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data.fill(Math.random() < .5 ? 0 : 255, i, i + 3);
    noise.data[i + 3] = Math.random() * 13;
  }
  pen.putImageData(noise, 0, 0);
  find('.lakeside-grain').style.backgroundImage = `url(${tile.toDataURL()})`;
}

let laidOut = 0, settling = 0;
function layOut() {
  if (scene.clientWidth < 10) return;
  laidOut = scene.clientWidth;
  arrange();
  hour = hourAt(minutes, season, weather);
  previous = performance.now();
  if (!arriving()) draw(0, previous);
  run();
}
void document.fonts.ready.then(() => {
  label(seasonButton, 'Season', season);
  pauseButton.hidden = calm.matches;
  grain();
  layOut();
  controls.toggleAttribute('data-ready', true);
  // Phone browsers change the height as their toolbars slide; only a new width needs a new valley.
  new ResizeObserver(() => {
    if (Math.abs(scene.clientWidth - laidOut) <= 1) return;
    clearTimeout(settling);
    settling = window.setTimeout(() => { scene.style.removeProperty('height'); layOut(); }, 120);
  }).observe(scene);
});
