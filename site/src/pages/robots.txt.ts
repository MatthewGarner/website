export function GET() {
  return new Response('User-agent: *\nAllow: /\n\nSitemap: https://www.matthewgarner.me/sitemap.xml\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
