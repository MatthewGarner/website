// Counts a page visit with Vercel Web Analytics. Only the page's address is sent:
// anything after ? or # is dropped first. Vercel's own script is a plain tag in the
// layout, because the site's trusted-types policy lets no script add another.
type VisitEvent = { url: string };
type Queue = (...args: unknown[]) => void;
const page = window as typeof window & { va?: Queue; vaq?: unknown[][] };

const off = () => { try { return localStorage.getItem('mg:visits') === 'off'; } catch { return false; } };
const asked = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

function count() {
  const va = page.va ??= (...args) => { (page.vaq ??= []).push(args); };
  va('beforeSend', (event: VisitEvent) => off() ? null : { ...event, url: location.origin + location.pathname });
  va('pageview', { path: location.pathname });
}
if (location.hostname === 'www.matthewgarner.me' && !asked && !off()) {
  // A page prepared ahead of a click is a visit only once the reader arrives.
  if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', count, { once: true });
  else count();
}

// The off switch on /privacy.
const box = document.querySelector('[data-visits]');
if (box) {
  const button = box.querySelector('button')!;
  const status = box.querySelector('[role=status]')!;
  const show = () => {
    status.textContent = asked ? 'Your browser asks sites not to track you, so your visits here are not counted.'
      : off() ? 'Your visits here are not counted.' : 'Your visits here are counted.';
    button.textContent = off() ? 'Count my visits' : 'Don’t count my visits';
    button.hidden = asked;
  };
  button.addEventListener('click', () => {
    try {
      if (off()) localStorage.removeItem('mg:visits');
      else localStorage.setItem('mg:visits', 'off');
    } catch {
      status.textContent = 'This browser is blocking storage, so the choice could not be saved.';
      return;
    }
    show();
  });
  show();
}
