import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(CLIENT_ROOT, 'dist');
const DIST_ASSETS_DIR = path.join(DIST_DIR, 'assets');

function parseCspDirectives(cspValue) {
  const directives = new Map();
  for (const rawPart of cspValue.split(';')) {
    const trimmed = rawPart.trim();
    if (!trimmed) continue;
    const [name, ...sources] = trimmed.split(/\s+/);
    directives.set(name.toLowerCase(), sources);
  }
  return directives;
}

describe('Phase 12: Minimum-Privilege Report-Only CSP & Production Bundle Hygiene', () => {
  it('maintains Content-Security-Policy-Report-Only with minimum required Meta and GA4 directives', () => {
    const vercelJson = JSON.parse(
      fs.readFileSync(path.join(CLIENT_ROOT, 'vercel.json'), 'utf8')
    );
    const headers = vercelJson.headers?.[0]?.headers || [];
    const reportOnly = headers.find(
      (h) => h.key === 'Content-Security-Policy-Report-Only'
    );
    const enforced = headers.find((h) => h.key === 'Content-Security-Policy');

    assert.ok(reportOnly, 'Content-Security-Policy-Report-Only header must exist');
    assert.equal(enforced, undefined, 'CSP must remain non-enforcing in Phase 12');

    const directives = parseCspDirectives(reportOnly.value);

    assert.deepEqual(directives.get('default-src'), ["'self'"]);
    assert.deepEqual(directives.get('base-uri'), ["'self'"]);
    assert.deepEqual(directives.get('form-action'), ["'self'"]);
    assert.deepEqual(directives.get('frame-ancestors'), ["'none'"]);
    assert.deepEqual(directives.get('object-src'), ["'none'"]);
    assert.equal(
      directives.has('frame-src'),
      false,
      'frame-src should not include Meta domains without browser evidence'
    );

    assert.deepEqual(directives.get('script-src'), [
      "'self'",
      'https://www.googletagmanager.com',
      'https://connect.facebook.net',
    ]);

    assert.deepEqual(directives.get('img-src'), [
      "'self'",
      'data:',
      'https://www.google-analytics.com',
      'https://www.googletagmanager.com',
      'https://www.facebook.com/tr/',
    ]);

    assert.deepEqual(directives.get('connect-src'), [
      "'self'",
      'https://lead-gen-server-beta.vercel.app',
      'https://www.google-analytics.com',
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://www.googletagmanager.com',
    ]);

    assert.equal(reportOnly.value.includes('unsafe-eval'), false);
    assert.equal(/(^|\s)\*(\s|;|$)/.test(reportOnly.value), false);
    assert.equal(reportOnly.value.includes('*.facebook.'), false);
  });

  it('verifies built dist/ contains no executable inline scripts, no source maps, and no backend secrets', () => {
    const distHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    const scriptTags = [...distHtml.matchAll(/<script\b([^>]*)>/gi)].map(
      (m) => m[1]
    );
    assert.ok(scriptTags.length >= 4);

    for (const attrs of scriptTags) {
      const hasSrc = /\bsrc\s*=/.test(attrs);
      const isJsonLd = /type\s*=\s*["']application\/ld\+json["']/i.test(attrs);
      assert.ok(
        hasSrc || isJsonLd,
        `Unexpected inline executable script in dist/index.html: <script${attrs}>`
      );
    }

    assert.ok(fs.existsSync(path.join(DIST_DIR, 'meta-pixel-init.js')));
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'ga-init.js')));

    const assetFiles = fs.readdirSync(DIST_ASSETS_DIR);
    assert.equal(
      assetFiles.some((file) => file.endsWith('.map')),
      false,
      'Production dist/assets must not contain source maps'
    );

    const jsFiles = assetFiles.filter((file) => file.endsWith('.js'));
    for (const file of jsFiles) {
      const content = fs.readFileSync(path.join(DIST_ASSETS_DIR, file), 'utf8');
      assert.equal(content.includes('MONGODB_URI'), false);
      assert.equal(content.includes('JWT_SECRET'), false);
      assert.equal(content.includes('TELEGRAM_BOT_TOKEN'), false);
    }
  });
});
