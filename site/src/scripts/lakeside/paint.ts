export type RGB = [number, number, number];
export type Pen = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** Eases from 0 to 1 as value passes between two edges, in either direction. */
export const smooth = (from: number, to: number, value: number) => {
  const u = clamp((value - from) / (to - from));
  return u * u * (3 - 2 * u);
};
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
export const blend = (from: RGB, to: RGB, amount: number) => from.map((value, i) => mix(value, to[i], amount)) as RGB;
export const css = (colour: RGB, alpha = 1) => `rgba(${colour.map(Math.round).join()},${alpha})`;
/** A repeatable sequence from 0 to 1, so the valley is the same on every visit. */
export const sequence = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const CREAM = rgb('#fff8e2');
export const SNOW = rgb('#fffaf2');

/** A canvas in CSS pixels at the given pixel ratio. Pass an old one to reuse it. */
export function sheet(width: number, height: number, ratio = 1, canvas = document.createElement('canvas')) {
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const g = canvas.getContext('2d')!;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { canvas, g };
}
/** A soft round spot, stretched wherever mist or shade is needed. */
export function spot(size: number, colour: RGB, alpha: number, inner = 0) {
  const { canvas, g } = sheet(size, size);
  const half = size / 2;
  const fill = g.createRadialGradient(half, half, inner, half, half, half);
  fill.addColorStop(0, css(colour, alpha));
  fill.addColorStop(1, css(colour, 0));
  g.fillStyle = fill;
  g.fillRect(0, 0, size, size);
  return canvas;
}
export function disc(g: Pen, x: number, y: number, radius: number) {
  g.beginPath();
  g.arc(x, y, radius, 0, TAU);
  g.fill();
}
export function halo(g: Pen, x: number, y: number, inner: number, outer: number, stops: [number, string][]) {
  const fill = g.createRadialGradient(x, y, inner, x, y, outer);
  for (const [at, colour] of stops) fill.addColorStop(at, colour);
  g.fillStyle = fill;
  g.fillRect(x - outer, y - outer, outer * 2, outer * 2);
}
