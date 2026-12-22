import { clamp, mix } from './paint';
import { LOOKS, dayPassed, nightPassed, type Hour } from './hour';

export interface Box { left: number; top: number; right: number; bottom: number }
/** The scene's size, and the words it has to leave room for. */
export interface Stage {
  width: number; height: number;
  ratio: number;
  phone: boolean;
  headline: Box; copy: Box;
  /** Where the far shore meets the sky, in CSS pixels from the top. */
  horizon: number;
  /** The lens: how large something one unit away appears. */
  focal: number;
}
export const EYE = .105;
/** Water begins at the far shore and ends under the near bank. */
export const shore = (stage: Stage) => stage.horizon + EYE / 3.1 * stage.focal;
export const nearShore = (stage: Stage) => stage.height * .93;

export function sunAt({ minutes, season }: Hour, { width, horizon }: Stage) {
  const passed = dayPassed(minutes, season);
  const below = passed < 0 ? -passed : passed > 1 ? passed - 1 : 0;
  return {
    x: mix(.05, .95, passed) * width,
    y: horizon - Math.sin(Math.PI * clamp(passed)) * LOOKS[season].peak * horizon * .8 + horizon * .02 + below * horizon * 1.2,
  };
}
export const moonPath = (phone: boolean) => phone ? { from: .1, to: .9 } : { from: .44, to: .97 };
export function moonAt({ minutes, season }: Hour, { width, height, phone, copy, horizon }: Stage) {
  const passed = nightPassed(minutes, season);
  const { from, to } = moonPath(phone);
  // It rises beside the headline and never behind the introduction.
  const climb = Math.max(height * .1, horizon - copy.bottom - height * .065);
  return { x: mix(from, to, passed) * width, y: horizon - Math.sin(Math.PI * clamp(passed)) * climb };
}
