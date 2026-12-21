// RFC 9116. Expires must be within a year, so each build renews it.
export function GET() {
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);
  const body = [
    'Contact: https://github.com/MatthewGarner/website/security/advisories/new',
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: en',
    'Canonical: https://www.matthewgarner.me/.well-known/security.txt',
  ].join('\n') + '\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
