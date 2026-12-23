import { TAU, mix, sheet } from './paint';
import type { Robin } from './robin';

const NATURE = 'https://nature.matthewgarner.me/', ROOM = 104, FOOT = 72, FLIGHT = 620;
/** Following a link to The Shifting Field, the robin goes on ahead. That page looks for the mark
    on the address, clears it, and lets its own robin fly in. */
export function departures({ robin, ready, light, leave, back }: {
  robin: () => Robin | undefined; ready: () => boolean; light: () => number; leave: () => void; back: () => void;
}) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>(`a[href="${NATURE}"]`)) link.hash = 'from=home';
  let overlay: HTMLCanvasElement | undefined;
  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest?.<HTMLAnchorElement>(`a[href="${NATURE}#from=home"]`), bird = robin();
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !bird || !ready()) return;
    event.preventDefault();
    if (overlay) return;
    const { canvas, g } = sheet(ROOM, ROOM, Math.min(2, devicePixelRatio || 1));
    overlay = canvas;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.robinLeaving = '';
    Object.assign(canvas.style, { position: 'fixed', zIndex: '30', left: '0', top: '0', width: `${ROOM}px`, height: `${ROOM}px`, pointerEvents: 'none' });
    document.body.append(canvas);
    leave();
    // From wherever it is, or from just above the window if it is out of sight; down past the link, then away.
    const box = link.getBoundingClientRect(), high = Math.max(-50, bird.y - scrollY), from = { x: bird.x, y: high };
    const past = { x: box.left + box.width / 2, y: box.top - 20 }, to = { x: innerWidth + 70, y: Math.max(40, box.top - innerHeight * .3) };
    const bend = { x: 2 * past.x - (from.x + to.x) / 2, y: 2 * past.y - (from.y + to.y) / 2 }, start = performance.now();
    const curve = (u: number, axis: 'x' | 'y') => mix(mix(from[axis], bend[axis], u), mix(bend[axis], to[axis], u), u);
    let last = from.x;
    const fly = (now: number) => {
      const u = Math.min(1, Math.max(0, now - start) / FLIGHT), x = curve(u, 'x'), y = curve(u, 'y');
      bird.soar(x, y, x < last ? -1 : 1);
      last = x;
      bird.draw(g, (now / 1000) % (TAU * 10), light(), ROOM / 2, FOOT);
      canvas.style.transform = `translate(${(x - ROOM / 2).toFixed(1)}px, ${(y - FOOT).toFixed(1)}px)`;
      if (u < 1 && overlay) requestAnimationFrame(fly);
    };
    requestAnimationFrame(fly);
    // A timer, not the last frame, so a slow device still follows the link on time.
    setTimeout(() => location.assign(link.href), FLIGHT);
  });
  // Coming back with the Back button finds the page as it was left, so bring the robin home.
  addEventListener('pageshow', (event) => {
    if (!event.persisted || !overlay) return;
    overlay.remove();
    overlay = undefined;
    back();
  });
}
