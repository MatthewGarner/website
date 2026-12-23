import { TAU, clamp, css, mix, rgb, type Pen } from './paint';

/** Somewhere to land. Size falls with distance, so the robin shrinks as it flies up the valley. */
export interface Perch { x: number; y: number; size: number; kind: 'letter' | 'twig' | 'wall' | 'grass' | 'sheep'; sheep?: number }

const BROWN = '#806050', DARK = '#5b4338', RED = '#ee6a2c';
const between = (low: number, high: number) => low + Math.random() * (high - low);
const oneOf = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** A robin who sings nothing, eats what it likes and does not care to be approached. */
export class Robin {
  x = 0; y = 0; size = 0;
  flying = false;
  perch?: Perch;
  private facing = -1;
  private from = { x: 0, y: 0, size: 0 };
  private progress = 0; private duration = 1; private arc = 0;
  private wait = 0; private flick = 0; private peck = 0; private look = 0;
  private pose = '';

  /** Settles without flying, for a first still picture or after the page changes shape. */
  sit(perch: Perch) {
    Object.assign(this, { x: perch.x, y: perch.y, size: perch.size, perch, flying: false, wait: between(6, 13) });
  }
  enter(x: number, y: number, perch: Perch) {
    Object.assign(this, { x, y, size: perch.size });
    this.fly(perch, 2.4, -20);
  }
  /** Held to a path drawn elsewhere, for the flight off the page. */
  soar(x: number, y: number, facing: number) {
    Object.assign(this, { x, y, facing, flying: true });
  }
  private fly(perch: Perch, duration?: number, arc?: number) {
    const far = distance(this, perch);
    this.from = { x: this.x, y: this.y, size: this.size };
    this.perch = perch;
    this.flying = true;
    this.progress = 0;
    this.duration = duration ?? .45 + far / 520;
    this.arc = arc ?? 30 + far * .12;
    this.facing = perch.x > this.x ? 1 : -1;
  }
  /** Leaves for somewhere away from the pointer, if there is anywhere. */
  leave(perches: Perch[], pointer: { x: number; y: number }) {
    const free = perches.filter((perch) => distance(perch, this) > 60 && distance(perch, pointer) > 110);
    // Mostly the headline, where it can be admired.
    const letters = free.filter(({ kind }) => kind === 'letter');
    const next = oneOf(letters.length && Math.random() < .55 ? letters : free);
    if (next) this.fly(next);
  }
  near(pointer: { x: number; y: number }, reach = 75) {
    return distance({ x: this.x, y: this.y - this.size * .5 }, pointer) < reach;
  }
  move(seconds: number, pointer: { x: number; y: number }, perches: () => Perch[]) {
    this.wait -= seconds; this.flick -= seconds; this.peck -= seconds;
    if (this.flying && this.perch) {
      this.progress = Math.min(1, this.progress + seconds / this.duration);
      const u = this.progress * this.progress * (3 - 2 * this.progress);
      this.x = mix(this.from.x, this.perch.x, u);
      this.y = mix(this.from.y, this.perch.y, u) - Math.sin(Math.PI * u) * this.arc;
      this.size = mix(this.from.size, this.perch.size, u);
      if (this.progress === 1) { this.flying = false; this.wait = between(6, 13); this.flick = .25; }
    } else if (this.near(pointer) || this.wait < 0) {
      this.leave(perches(), pointer);
    } else if (Math.random() < seconds * (this.perch?.kind === 'grass' ? 1.4 : .5)) {
      const hungry = this.perch?.kind === 'grass' && Math.random() < .6;
      if (hungry) this.peck = .35;
      else oneOf([() => { this.flick = .2; }, () => { this.peck = .35; }, () => { this.look = between(-2, 1); }, () => { this.facing *= -1; }])();
    }
  }
  /** Draws only when something has changed. Returns whether it did. */
  draw(g: Pen, t: number, light: number, centre: number, foot: number) {
    const { flying, facing, flick, peck, look, size } = this;
    const pose = [flying ? t : 0, facing, flick > 0, peck > 0 ? t : 0, look, size.toFixed(1), light.toFixed(2)].join();
    if (pose === this.pose) return false;
    this.pose = pose;
    g.clearRect(0, 0, centre * 2, centre * 2);
    g.save();
    g.translate(centre, foot);
    g.scale(facing * size, size);
    const oval = (x: number, y: number, rx: number, ry: number, turn: number, colour: string) => {
      g.fillStyle = colour;
      g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fill();
    };
    if (!flying) {
      g.strokeStyle = '#6d4a3c';
      g.lineWidth = .045;
      g.stroke(new Path2D('M-.03-.3L-.02 0H.08M.1-.3L.12 0H.22'));
    }
    g.translate(0, -.55);
    g.rotate((flying ? -.12 : peck > 0 ? .55 * Math.sin(Math.PI * clamp(peck / .35)) : 0) - .25);
    g.save();
    g.translate(-.36, .06);
    g.rotate(flick > 0 ? -.17 : .18);
    g.fillStyle = DARK;
    g.fill(new Path2D('M.05-.09L-.5-.05V.07L.05 .1Z'));
    g.restore();
    oval(0, 0, .46, .36, .1, BROWN);
    oval(.03, .13, .36, .25, .12, '#f1e8dc');
    oval(.24, -.08, .29, .35, -.2, '#a3a6b4');
    oval(.29, -.02, .25, .31, -.3, RED);
    g.save();
    g.rotate(look * .1);
    oval(.27, -.33, .25, .25, 0, BROWN);
    oval(.38, -.25, .17, .19, .2, RED);
    g.fillStyle = '#3a2a28';
    g.fill(new Path2D('M.5-.38L.68-.3L.5-.26Z'));
    oval(.33, -.37, .05, .05, 0, '#17121a');
    oval(.345, -.385, .016, .016, 0, '#fff');
    g.restore();
    g.fillStyle = DARK;
    if (flying) {
      const beat = Math.sin(t * 34);
      g.beginPath();
      g.moveTo(.18, -.12);
      g.quadraticCurveTo(-.05, -.75 * beat - .2, -.45, -.95 * beat);
      g.quadraticCurveTo(-.4, -.3 * beat, -.2, .05);
      g.fill();
    } else {
      g.fill(new Path2D('M.12-.16Q-.25-.24-.52 .06Q-.16 .24 .08 .1Z'));
      g.strokeStyle = BROWN;
      g.lineWidth = .025;
      g.stroke(new Path2D('M-.1 .02L-.42 .06M-.08 .08L-.34 .11'));
    }
    g.restore();
    // Feathers take on the dusk with everything else.
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = css(rgb('#181030'), .4 * (1 - light));
    g.fillRect(0, 0, centre * 2, centre * 2);
    g.globalCompositeOperation = 'source-over';
    return true;
  }
}
