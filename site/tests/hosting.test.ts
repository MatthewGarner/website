import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

test('the deployable package keeps old URLs, canonical pages and genuine 404 responses', () => {
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/package-vercel.ts']);
  const { routes, overrides } = JSON.parse(fs.readFileSync('.vercel/output/config.json', 'utf8'));
  const resolve = (url: string) => routes.find((route: { src?: string; continue?: boolean }) => route.src && !route.continue && new RegExp(route.src).test(url));
  for (const suffix of ['', '/', '.html', '/index.html']) {
    const alias = resolve('/posts/ill-stay-home-thanks' + suffix);
    assert.equal(alias.status, 308);
    assert.equal(alias.headers.Location, "/i'll-stay-home-thanks");
  }
  assert.equal(resolve('/drifting').dest, '/drifting/index.html');
  assert.equal(resolve("/i'll-stay-home-thanks").dest, "/i'll-stay-home-thanks/index.html");
  assert.equal(resolve('/drifting/').headers.Location, '/drifting');
  assert.equal(resolve('/index.html').headers.Location, '/');
  assert.equal(resolve('/').dest, '/index.html');
  assert.equal(resolve('/missing-article').status, 404);
  assert.equal(resolve('/missing-article').dest, '/404.html');
  assert.match(overrides['index.xml'].contentType, /application\/rss\+xml/);
  assert.ok(fs.existsSync('.vercel/output/static/images/profile.jpg'));
  const files = fs.readdirSync('.vercel/output/static', { recursive: true }).map(String);
  assert.ok(files.every((file) => !/\.(?:md|ts|astro|map)$/.test(file)));
  assert.ok(!files.some((file) => /(?:^|\/)(?:private|templates|tests)(?:\/|$)/.test(file)));
});

test('every response carries the security headers, allowing only this build\'s inline scripts', () => {
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/package-vercel.ts']);
  const { routes } = JSON.parse(fs.readFileSync('.vercel/output/config.json', 'utf8'));
  const first = routes[0];
  assert.equal(first.src, '^/.*$');
  assert.equal(first.continue, true);
  assert.equal(first.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(first.headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
  const csp: string = first.headers['Content-Security-Policy'];
  assert.match(csp, /frame-src https:\/\/tools\.matthewgarner\.me(;|$)/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /require-trusted-types-for 'script'/);
  assert.match(csp, /worker-src 'none'/);
  assert.equal(first.headers['Cross-Origin-Opener-Policy'], 'same-origin');
  const scriptSrc = csp.split('; ').find((part) => part.startsWith('script-src '))!;
  assert.doesNotMatch(scriptSrc, /unsafe-inline|unsafe-eval/);
  const allowed = new Set(scriptSrc.match(/'sha256-[^']+'/g));
  const pages = fs.readdirSync('.vercel/output/static', { recursive: true }).map(String).filter((file) => file.endsWith('.html'));
  for (const page of pages) {
    const html = fs.readFileSync(`.vercel/output/static/${page}`, 'utf8');
    for (const [, body] of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
      assert.ok(allowed.has(`'sha256-${createHash('sha256').update(body).digest('base64')}'`), `${page} has an inline script the policy blocks`);
    }
  }
});

test('crawlers and security researchers find their files', () => {
  const robots = fs.readFileSync('dist/robots.txt', 'utf8');
  assert.match(robots, /^Sitemap: https:\/\/www\.matthewgarner\.me\/sitemap\.xml$/m);
  const security = fs.readFileSync('dist/.well-known/security.txt', 'utf8');
  assert.match(security, /^Contact: https:\/\//m);
  const expires = new Date(security.match(/^Expires: (.+)$/m)![1]);
  assert.ok(expires.getTime() > Date.now() && expires.getTime() <= Date.now() + 366 * 86_400_000);
});
