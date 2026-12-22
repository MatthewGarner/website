import { blend, clamp, rgb, smooth, type RGB } from './paint';

export const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn'] as const;
export const WEATHERS = ['Clear', 'Mist', 'Rain', 'Snow'] as const;
export type Season = typeof SEASONS[number];
export type Weather = typeof WEATHERS[number];

interface SeasonLook {
  /** Sunrise and sunset in minutes after midnight, for a valley in Cumbria. */
  rise: number; set: number;
  /** How high the midday sun climbs, against midsummer. */
  peak: number;
  low: RGB; high: RGB; near: RGB; wood: RGB;
  /** The height at which snow lies in clear weather. */
  snowline: number;
}
export const LOOKS: Record<Season, SeasonLook> = {
  Winter: { rise: 485, set: 955, peak: .46, low: rgb('#c99b83'), high: rgb('#a98d9d'), near: rgb('#7b5a6c'), wood: rgb('#4d4468'), snowline: .3 },
  Spring: { rise: 375, set: 1190, peak: .8, low: rgb('#b7cc78'), high: rgb('#b3a7b0'), near: rgb('#6f9657'), wood: rgb('#46705c'), snowline: 9 },
  Summer: { rise: 285, set: 1280, peak: 1, low: rgb('#a4bd68'), high: rgb('#bd8fc9'), near: rgb('#5d8753'), wood: rgb('#386153'), snowline: 9 },
  Autumn: { rise: 430, set: 1090, peak: .68, low: rgb('#e79a58'), high: rgb('#b98a80'), near: rgb('#a8653f'), wood: rgb('#5c4b4a'), snowline: 9 },
};
/** Sky colours from the top down to the horizon. */
type Sky = [RGB, RGB, RGB];
const NIGHT = ['#0f0d1c', '#241d3d', '#4a3d68'].map(rgb) as Sky;
const DUSK = ['#3d2f66', '#a8628f', '#ffb27c'].map(rgb) as Sky;
const DAY = ['#8f8fd0', '#c3b8e2', '#fbf0dc'].map(rgb) as Sky;

export interface Hour {
  minutes: number; season: Season; weather: Weather;
  /** The sun's height: 1 at noon, 0 on the horizon, negative at night. */
  altitude: number;
  /** Daylight and sunset colour, each from 0 to 1. */
  light: number; glow: number;
  sky: Sky;
  /** The colour of words on the upper sky, for the masthead, and lower down, for the introduction. */
  inks: [string, string];
}

const luminance = (colour: RGB) => colour.reduce((sum, value, i) => {
  const c = value / 255;
  return sum + (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i];
}, 0);
const DARK_INK = '#1c1726', LIGHT_INK = '#fffaf0';
const darkest = luminance(rgb(DARK_INK)), lightest = luminance(rgb(LIGHT_INK));
/** The clearer ink at a given depth in the sky. Pale words suit a violet dusk, so dark ones must be clearly better. */
function readable(sky: Sky, depth: number) {
  const behind = luminance(blend(sky[0], sky[1], depth));
  return (behind + .05) / (darkest + .05) > 1.3 * (lightest + .05) / (behind + .05) ? DARK_INK : LIGHT_INK;
}

export function hourAt(minutes: number, season: Season, weather: Weather): Hour {
  const { rise, set } = LOOKS[season];
  const altitude = minutes > rise && minutes < set
    ? Math.sin(Math.PI * (minutes - rise) / (set - rise))
    : -Math.sin(Math.PI * nightPassed(minutes, season));
  const light = smooth(-.2, .4, altitude);
  const glow = Math.exp(-((altitude - .02) ** 2) / .03);
  const cover = { Clear: 0, Mist: .45, Rain: 1, Snow: .8 }[weather];
  const sky = NIGHT.map((night, i) => {
    const open = blend(blend(night, DAY[i], light), DUSK[i], glow * .95 * (1 - cover * .35));
    const grey = open[0] * .3 + open[1] * .59 + open[2] * .11;
    const dull = weather === 'Rain' ? 1 - .17 * light : 1;
    return blend(open, [grey * .93, grey * .93, grey * 1.04], cover * .55).map((value) => Math.min(255, value * dull));
  }) as Sky;
  return { minutes, season, weather, altitude, light, glow, sky, inks: [readable(sky, .15), readable(sky, .75)] };
}
/** How much of the day, or of the night, has gone by, from 0 to 1. */
export const dayPassed = (minutes: number, season: Season) => (minutes - LOOKS[season].rise) / (LOOKS[season].set - LOOKS[season].rise);
export function nightPassed(minutes: number, season: Season) {
  const { rise, set } = LOOKS[season];
  return (minutes <= rise ? minutes + 1440 - set : minutes - set) / (1440 - set + rise);
}
export const seasonOf = (date: Date) => SEASONS[Math.floor(((date.getMonth() + 1) % 12) / 3)];
export const minutesOf = (date: Date) => date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
/** Tonight's real moon, from 0 (new) through .5 (full) to 1. */
export const moonPhase = () => {
  const days = (Date.now() / 864e5 - 10962.76) % 29.530588;
  return ((days + 29.530588) % 29.530588) / 29.530588;
};
/** Stars need darkness and a break in the weather. */
export const starlight = ({ altitude, weather }: Hour) =>
  (1 - smooth(-.42, -.02, altitude)) * { Clear: 1, Mist: .35, Rain: .06, Snow: .06 }[weather];

/** The opening sky for each half hour of each season, so the first paint is already the right colour. */
export function firstLight() {
  const hex = (colour: RGB) => colour.map((value) => Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0')).join('');
  return SEASONS.map((season) => Array.from({ length: 48 }, (_, i) => {
    const { sky, inks } = hourAt(i * 30 + 15, season, 'Clear');
    return sky.map(hex).join('') + inks.map((ink) => INKS.indexOf(ink)).join('');
  }));
}
export const INKS = [DARK_INK, LIGHT_INK];
