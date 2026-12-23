import { TAU, blend, css, mix, rgb, type Pen, type RGB } from './paint';
import { nearShore, shore, type Stage } from './stage';
import { seasonOf, type Hour, type Season } from './hour';

type Kind = 'thrush' | 'swallow' | 'swift';
export interface Visitor { slug: string; name: string; kind: Kind; back: RGB; mark: RGB; year: string }
/* How much of each bird's own peak is reported in Britain in each of the 52 weeks, in tenths.
   Rounded down from birdyear.json in The Shifting Field, which takes it from eBird records on GBIF. */
const VISITORS: Visitor[] = [
  { slug: 'redwing', name: 'Redwings', kind: 'thrush', back: rgb('#54423f'), mark: rgb('#c4552f'), year: '7776665555432100000000000000000000000013689999999998' },
  { slug: 'fieldfare', name: 'Fieldfares', kind: 'thrush', back: rgb('#5d3f3a'), mark: rgb('#a9b0c2'), year: '7776655444322110000000000000000000000000257899999987' },
  { slug: 'swallow', name: 'Swallows', kind: 'swallow', back: rgb('#262a52'), mark: rgb('#b9482f'), year: '0000000000001356788888888899999999998753210000000000' },
  { slug: 'sand-martin', name: 'Sand Martins', kind: 'swallow', back: rgb('#6d5647'), mark: rgb('#6d5647'), year: '0000000000135789998777777888898888764310000000000000' },
  { slug: 'house-martin', name: 'House Martins', kind: 'swallow', back: rgb('#2a2f4d'), mark: rgb('#fffaf2'), year: '0000000000000123456778888899999999998642100000000000' },
  { slug: 'swift', name: 'Swifts', kind: 'swift', back: rgb('#2c2430'), mark: rgb('#2c2430'), year: '0000000000000000246788889999976432100000000000000000' },
];
/** The week that stands for a season the reader has turned to: late January, May, July and late October. */
const MIDDLE: Record<Season, number> = { Winter: 3, Spring: 18, Summer: 26, Autumn: 43 };
const weekOf = (date: Date) => Math.min(51, Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 6048e5));

/** The birds that are properly here: at least half as widely reported as in their best week. At most three. */
export function visitorsIn(season: Season, today = new Date()) {
  const week = season === seasonOf(today) ? weekOf(today) : MIDDLE[season];
  return VISITORS.filter(({ year }) => Number(year[week]) >= 5)
    .sort((a, b) => Number(b.year[week]) - Number(a.year[week])).slice(0, 3);
}
/** The RSPB's guide to each bird, which files them under the same names. */
export const pageOf = (slug: string) => `https://www.rspb.org.uk/birds-and-wildlife/${slug}`;

/** A bird on the wing, seen from a little above and heading along the x axis. One unit is half its wingspan. */
function flyer(g: Pen, { kind, back, mark, slug }: Visitor, x: number, y: number, size: number, heading: number, open: number, dusk: number) {
  const night = rgb('#1d1733'), dark = css(blend(back, night, dusk)), light = css(blend(mark, night, dusk * .7));
  g.save();
  g.translate(x, y);
  g.rotate(heading);
  g.scale(size, size);
  g.fillStyle = dark;
  const sweep = kind === 'thrush' ? .22 : kind === 'swift' ? .72 : .55, chord = kind === 'thrush' ? .34 : .2;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(.2, 0);
    g.quadraticCurveTo(.3, side * open * .5, -sweep, side * open);
    g.quadraticCurveTo(-chord * .5, side * open * .45, -chord, 0);
    g.fill();
    // Swallows trail long streamers; the others have a plainer tail.
    const long = slug === 'swallow' ? 1.15 : kind === 'thrush' ? .72 : .66;
    g.beginPath();
    g.moveTo(-.2, side * .1);
    g.lineTo(-long, side * (kind === 'thrush' ? .13 : .2));
    g.lineTo(-.5, 0);
    g.fill();
  }
  g.beginPath(); g.ellipse(0, 0, .46, .15, 0, 0, TAU); g.fill();
  g.fillStyle = light;
  if (slug === 'redwing') { g.beginPath(); g.ellipse(-.02, .13, .17, .05, 0, 0, TAU); g.ellipse(-.02, -.13, .17, .05, 0, 0, TAU); g.fill(); }
  if (slug === 'fieldfare' || slug === 'swallow') { g.beginPath(); g.ellipse(.36, 0, .13, .11, 0, 0, TAU); g.fill(); }
  if (slug === 'fieldfare' || slug === 'house-martin') { g.beginPath(); g.ellipse(-.32, 0, .13, .1, 0, 0, TAU); g.fill(); }
  g.restore();
}
/** A thrush on the grass, upright between runs, as they stand in winter fields. */
function stander(g: Pen, { back, mark, slug }: Visitor, x: number, y: number, size: number, facing: number, stoop: number, dusk: number) {
  const night = rgb('#1d1733'), tone = (colour: RGB) => css(blend(colour, night, dusk * .8));
  const oval = (a: number, b: number, c: number, d: number, turn: number, colour: RGB) => { g.fillStyle = tone(colour); g.beginPath(); g.ellipse(a, b, c, d, turn, 0, TAU); g.fill(); };
  g.save();
  g.translate(x, y);
  g.scale(facing * size, size);
  g.strokeStyle = tone(rgb('#8a5a3c'));
  g.lineWidth = .09;
  g.beginPath(); g.moveTo(-.05, -.4); g.lineTo(-.02, 0); g.moveTo(.12, -.4); g.lineTo(.15, 0); g.stroke();
  g.translate(0, -.6);
  g.rotate(-.42 + stoop);
  oval(-.62, .02, .34, .09, 0, back);
  oval(0, 0, .5, .28, 0, back);
  oval(.1, .12, .38, .18, 0, rgb('#eadfce'));
  if (slug === 'redwing') oval(-.02, .12, .22, .09, 0, mark);
  oval(.46, -.14, .2, .18, 0, slug === 'fieldfare' ? mark : back);
  if (slug === 'redwing') oval(.5, -.2, .13, .035, .1, rgb('#f3e6cd'));
  g.fillStyle = tone(rgb('#d9a441'));
  g.beginPath(); g.moveTo(.62, -.2); g.lineTo(.82, -.12); g.lineTo(.62, -.08); g.fill();
  g.restore();
}

/** Draws whoever is here by daylight, and returns where each one is so that it can be picked out. */
export function drawVisitors(g: Pen, stage: Stage, { light }: Hour, t: number, here: Visitor[]) {
  const { width, height, phone } = stage, seen: { x: number; y: number; slug: string }[] = [];
  if (light < .12) return seen;
  const top = shore(stage), lake = nearShore(stage) - top, wing = height * (phone ? .0135 : .017), dusk = .5 * (1 - light);
  here.forEach((one, order) => {
    if (one.kind === 'thrush') {
      // A loose flock bounds across the lake: a burst of beats, then a dip on closed wings.
      for (let i = 0; i < (phone ? 4 : 7); i++) {
        const phase = i * 2.4 + order, along = (t * .021 + .16 + order * .5 + i * (phone ? .052 : .024) + (i % 3) * .009) % 1.25 - .12;
        const beating = Math.sin(t * 2.1 + phase) > -.35, x = along * width;
        const y = top + lake * (.02 + order * .12 + (i * .37 % 1) * .34) + Math.sin(t * 2.1 + phase) * wing * .45;
        flyer(g, one, x, y, wing, -.12 * Math.cos(t * 2.1 + phase), beating ? .76 + .24 * Math.cos(t * 17 + phase) : .45, dusk);
        seen.push({ x, y, slug: one.slug });
      }
      for (const [i, at] of (phone ? [.2 + order * .4] : [[.225, .345, .77], [.475, .7, .735]][order % 2]).entries()) {
        const x = at * width, y = (phone ? .932 : .914 + (i % 2) * .014) * height, turn = Math.sin(t * .31 + i * 2 + order * 3);
        stander(g, one, x, y, wing * 1.05, turn > 0 ? 1 : -1, turn > .55 || turn < -.7 ? .75 + .2 * Math.sin(t * 9) : 0, dusk);
        seen.push({ x, y: y - wing * .6, slug: one.slug });
      }
      return;
    }
    // Swallows and martins hawk low over the water in figures of eight; Swifts race higher and wider.
    const swift = one.kind === 'swift', pace = swift ? .62 : .42;
    for (let i = 0; i < (phone ? 2 : swift ? 5 : 3); i++) {
      const a = t * pace + i * (swift ? .22 : 2.1) + order * 1.3, middle = mix(.24, .78, (order * .37 + (swift ? 0 : i * .31) + .1) % 1);
      const rx = width * (swift ? .3 : .15), ry = lake * (swift ? .32 : .26), cy = top + lake * (swift ? -.12 : .32 + (i % 2) * .12);
      const x = middle * width + Math.cos(a) * rx, y = cy + Math.sin(a * 2 + order) * ry;
      const heading = Math.atan2(Math.cos(a * 2 + order) * 2 * ry, -Math.sin(a) * rx);
      flyer(g, one, x, y, wing * (swift ? 1.15 : .95), heading, Math.sin(t * .9 + i) > .2 ? .95 : .68 + .32 * Math.cos(t * 21 + i), dusk);
      seen.push({ x, y, slug: one.slug });
    }
  });
  return seen;
}
