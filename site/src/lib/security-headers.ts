import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { TOOLS_ORIGIN } from './tool-embeds';

const walk = (directory: string): string[] => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const file = path.join(directory, entry.name);
  return entry.isDirectory() ? walk(file) : [file];
});

// Pages carry small inline scripts. Hash exactly those rendered in this build so the
// policy allows them and nothing else; it is regenerated with every package.
// The browser test fixture serves the same headers, so tests run under this policy.
export function securityHeaders(dist: string): Record<string, string> {
  const inlineScripts = new Set<string>();
  for (const file of walk(dist).filter((file) => file.endsWith('.html'))) {
    for (const [, body] of fs.readFileSync(file, 'utf8').matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
      inlineScripts.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`);
    }
  }
  const contentSecurityPolicy = [
    "default-src 'self'",
    `script-src 'self' ${[...inlineScripts].sort().join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${TOOLS_ORIGIN}`,
    "worker-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // No page script builds HTML from strings; refuse any that tries.
    "require-trusted-types-for 'script'",
    "trusted-types 'none'",
  ].join('; ');
  return {
    'Content-Security-Policy': contentSecurityPolicy,
    'Cross-Origin-Opener-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  };
}
