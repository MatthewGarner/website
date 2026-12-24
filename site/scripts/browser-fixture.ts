import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { securityHeaders } from '../src/lib/security-headers';
import { bookArtNames } from '../src/lib/book-art';

// Build a real article with rich content in a disposable copy, never the publishing folder.
const source = path.resolve(import.meta.dirname, '..');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'site-browser-'));
const project = path.join(directory, 'site');
fs.mkdirSync(project);
process.on('exit', () => fs.rmSync(directory, { recursive: true, force: true }));
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => process.exit(0));
for (const entry of ['src', 'astro.config.ts', 'tsconfig.json', 'package.json']) fs.cpSync(path.join(source, entry), path.join(project, entry), { recursive: true });
fs.symlinkSync(path.join(source, 'node_modules'), path.join(project, 'node_modules'), 'dir');
fs.cpSync(path.join(source, '../content'), path.join(directory, 'content'), { recursive: true });
// The homepage tests name these three pieces. Pin them here so that choosing different
// homepage writing in content/ cannot fail the checks.
const homepage = ['The gardening metaphor.md', 'Rediscovering the joy of running.md', 'Drifting.md'];
for (const entry of fs.readdirSync(path.join(directory, 'content'), { recursive: true, encoding: 'utf8' })) {
  if (!entry.endsWith('.md') || entry.split(path.sep)[0] === 'templates') continue;
  const file = path.join(directory, 'content', entry);
  const { data, content } = matter(fs.readFileSync(file, 'utf8'));
  const order = homepage.indexOf(entry) + 1;
  if (!order && !data.featured) continue;
  const { featured, featureOrder, ...rest } = data;
  fs.writeFileSync(file, matter.stringify(content, order ? { ...rest, featured: true, featureOrder: order } : rest));
}
let sample = fs.readFileSync(path.join(source, 'tests/fixtures/reading-sample.md'), 'utf8');
sample += '\n\nA repeated reference checks keyboard return.[^pace]\n';
sample = sample.replace('This footnote is deliberately brief.', 'This footnote is deliberately brief. See [Drifting](/drifting).');
fs.writeFileSync(path.join(directory, 'content/interaction-sample.md'), sample);
fs.writeFileSync(path.join(directory, 'content/tool-embed-sample.md'), '---\ntitle: Demand and waiting\n---\nA figure makes room for an experiment.\n\n```tool\nexample: flow-queues-v1\n```\n\nCompare a second independent example.\n\n```tool\nexample: flow-queues-v1\n```');
fs.writeFileSync(path.join(directory, 'content/tool-embed-standard-sample.md'), '---\ntitle: Standard example\n---\nA standard example addresses the live tool.\n\n```tool\nexample: rank-priorities-v1\n```');
// Personal-page examples belong only in this disposable build, never the author's vault.
fs.writeFileSync(path.join(directory, 'content/Now.md'), '---\ntitle: Now\nslug: now\nupdated: 2026-09-27\nexcerpt: Making a little room for reading and small projects.\n---\n## Work & making\n\nA current project, with [a link to an essay](/drifting).\n\n## Away from the screen\n\nA few walks and a good book.');
const illustrated = bookArtNames.map((art) => `  - title: Illustrated ${art}\n    author: Cover Author\n    art: ${art}\n    url: https://example.com/${art}\n`).join('');
fs.writeFileSync(path.join(directory, 'content/Bookshelf.md'), '---\ntitle: Bookshelf\nslug: bookshelf\ndescription: Favourites and books on the go.\nbooks:\n  - title: The Current Read\n    author: Example Author\n    status: reading\n    note: A short note about the book currently on the go.\n  - title: A Favourite Book\n    author: Another Author\n    note: A few words about what makes this one worth keeping.\n    cover: images/profile.jpg\n    url: https://example.com/book\n  - title: A Longer Book Title About Journeys and Unexpected Discoveries\n    author: A. N. Author\n    note: A longer title should sit comfortably on the shelf.\n' + illustrated + '---\nA small selection, kept for the pleasure of returning to it.');
const require = createRequire(import.meta.url);
const astro = path.resolve(path.dirname(require.resolve('astro/package.json')), require('astro/package.json').bin.astro);
execFileSync(process.execPath, [astro, 'build'], { cwd: project, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }, stdio: 'inherit' });
const dist = path.join(project, 'dist');
// Serve the production headers so every browser test runs under the real policy.
const headers = securityHeaders(dist);
const port = Number(process.env.BROWSER_TEST_PORT ?? 4335);
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.xml': 'application/xml' };
http.createServer((request, response) => {
  let file: string;
  try { file = path.resolve(dist, '.' + decodeURIComponent(new URL(request.url!, 'http://localhost').pathname)); }
  catch { response.writeHead(400).end(); return; }
  // Vercel adds this script to the live site. Here it records nothing.
  if (file === path.join(dist, '_vercel/insights/script.js')) { response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(); return; }
  if (file !== dist && !file.startsWith(dist + path.sep)) { response.writeHead(404).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { response.writeHead(404).end(); return; }
  response.setHeader('Content-Type', types[path.extname(file)] ?? 'application/octet-stream');
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
  fs.createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`Browser fixture ready at http://127.0.0.1:${port}`));
