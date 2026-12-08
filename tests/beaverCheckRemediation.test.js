import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(CLIENT_ROOT, 'public');
const DIST_DIR = path.join(CLIENT_ROOT, 'dist');

let viteServer;
let AuthContext;
let AppRoutes;
let preloadAppRoutes;
let PrivacyConsentProvider;
let Navbar;
let Footer;
let HomePage;
let seoMetadata;
let rolesModule;

before(async () => {
  const viteConfig = (
    await import(pathToFileURL(path.join(CLIENT_ROOT, 'vite.config.js')).href)
  ).default;

  viteServer = await createServer({
    root: CLIENT_ROOT,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
    configFile: false,
    plugins: viteConfig.plugins,
  });

  ({ AuthContext } = await viteServer.ssrLoadModule('/src/context/AuthContext.jsx'));
  const routesMod = await viteServer.ssrLoadModule('/src/routes/AppRoutes.jsx');
  AppRoutes = routesMod.default;
  preloadAppRoutes = routesMod.preloadAppRoutes;
  await preloadAppRoutes();
  ({ PrivacyConsentProvider } = await viteServer.ssrLoadModule(
    '/src/context/PrivacyConsentContext.jsx'
  ));
  ({ default: Navbar } = await viteServer.ssrLoadModule(
    '/src/components/common/Navbar.jsx'
  ));
  ({ default: Footer } = await viteServer.ssrLoadModule(
    '/src/components/common/Footer.jsx'
  ));
  ({ default: HomePage } = await viteServer.ssrLoadModule(
    '/src/pages/customer/HomePage.jsx'
  ));
  seoMetadata = await viteServer.ssrLoadModule('/src/config/seoMetadata.js');
  rolesModule = await viteServer.ssrLoadModule('/src/constants/roles.js');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

function renderAtRoute(routePath) {
  const authValue = {
    user: null,
    role: null,
    isAuthenticated: false,
    isCheckingAuth: false,
    sessionExpired: false,
    isDsa: false,
    isSuperAdmin: false,
    loginDsa: async () => null,
    loginSuperAdmin: async () => null,
    logout: async () => {},
    checkSession: async () => {},
    clearSessionExpired: () => {},
  };

  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [routePath] },
      React.createElement(
        AuthContext.Provider,
        { value: authValue },
        React.createElement(
          PrivacyConsentProvider,
          null,
          React.createElement(AppRoutes)
        )
      )
    )
  );
}

describe('BeaverCheck Remediation Verification Suite', () => {
  it('1. configures production security headers, COOP, COEP, CORP, Permissions-Policy, Vary, and non-catch-all rewrites', () => {
    const vercelJson = JSON.parse(
      fs.readFileSync(path.join(CLIENT_ROOT, 'vercel.json'), 'utf8')
    );

    assert.equal(vercelJson.cleanUrls, true);
    assert.equal(vercelJson.trailingSlash, false);

    const globalHeaders = Object.fromEntries(
      vercelJson.headers.find((r) => r.source === '/(.*)').headers.map((h) => [h.key, h.value])
    );

    assert.equal(globalHeaders['X-Content-Type-Options'], 'nosniff');
    assert.equal(globalHeaders['X-Frame-Options'], 'DENY');
    assert.equal(globalHeaders['Referrer-Policy'], 'strict-origin-when-cross-origin');
    assert.equal(globalHeaders['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains');
    assert.equal(globalHeaders['Cross-Origin-Opener-Policy'], 'same-origin');
    assert.equal(globalHeaders['Cross-Origin-Embedder-Policy'], 'credentialless');
    assert.equal(globalHeaders['Cross-Origin-Resource-Policy'], 'same-origin');
    assert.equal(
      globalHeaders['Access-Control-Allow-Origin'],
      'https://lead-generation-clinet.vercel.app'
    );
    assert.equal(globalHeaders['Vary'], 'Accept-Encoding');

    for (const feature of ['serial=()', 'midi=()', 'accelerometer=()', 'gyroscope=()', 'magnetometer=()']) {
      assert.ok(
        globalHeaders['Permissions-Policy'].includes(feature),
        `Missing Permissions-Policy directive: ${feature}`
      );
    }

    // Must not blindly rewrite /(.*) to /index.html (which causes soft-404 HTTP 200 responses)
    const hasCatchAllRewrite = vercelJson.rewrites.some(
      (r) => r.source === '/(.*)' || r.source === '/:path*'
    );
    assert.equal(hasCatchAllRewrite, false);
    assert.ok(
      vercelJson.rewrites.some(
        (r) => r.source === '/manifest.json' && r.destination === '/site.webmanifest'
      )
    );
  });

  it('2. provides valid robots.txt, sitemap.xml, RFC 9116 security.txt, and valid site.webmanifest', () => {
    const robotsTxt = fs.readFileSync(path.join(PUBLIC_DIR, 'robots.txt'), 'utf8');
    assert.match(robotsTxt, /^User-agent: \*/m);
    assert.match(robotsTxt, /^Allow: \//m);
    assert.match(robotsTxt, /^Disallow: \/dsa/m);
    assert.match(robotsTxt, /^Disallow: \/super-admin/m);
    assert.match(robotsTxt, /^Disallow: \/application-success/m);
    assert.match(
      robotsTxt,
      /^Sitemap: https:\/\/lead-generation-clinet\.vercel\.app\/sitemap\.xml/m
    );

    const sitemapXml = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
    assert.match(sitemapXml, /<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(sitemapXml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
    const locs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    assert.ok(locs.length >= 7);
    assert.ok(locs.includes('https://lead-generation-clinet.vercel.app/'));
    assert.ok(locs.includes('https://lead-generation-clinet.vercel.app/apply'));
    assert.ok(locs.includes('https://lead-generation-clinet.vercel.app/cookie-policy'));
    assert.ok(!locs.some((u) => u.includes('/dsa') || u.includes('/super-admin') || u.includes('/application-success')));
    const lastmods = [...sitemapXml.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map((m) => m[1]);
    assert.equal(lastmods.length, locs.length);
    for (const d of lastmods) {
      assert.match(d, /^\d{4}-\d{2}-\d{2}$/);
    }

    const securityTxt = fs.readFileSync(
      path.join(PUBLIC_DIR, '.well-known', 'security.txt'),
      'utf8'
    );
    assert.match(securityTxt, /^Contact: mailto:hunchmind\.contact@gmail\.com$/m);
    assert.match(
      securityTxt,
      /^Canonical: https:\/\/lead-generation-clinet\.vercel\.app\/\.well-known\/security\.txt$/m
    );
    const expiresMatch = securityTxt.match(/^Expires: (.+)$/m);
    assert.ok(expiresMatch);
    assert.ok(Date.parse(expiresMatch[1]) > Date.now());

    const manifest = JSON.parse(
      fs.readFileSync(path.join(PUBLIC_DIR, 'site.webmanifest'), 'utf8')
    );
    assert.equal(manifest.name, 'MUKTIVA');
    assert.equal(manifest.start_url, '/');
    assert.equal(manifest.id, '/');
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
    for (const icon of manifest.icons) {
      const iconPath = path.join(PUBLIC_DIR, icon.src.replace(/^\//, ''));
      assert.ok(fs.existsSync(iconPath), `Manifest icon missing: ${icon.src}`);
    }
  });

  it('3. generates route-specific static HTML snapshots, 404.html, JSON-LD, and SEO metadata in dist/', () => {
    const distIndex = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    assert.ok(
      distIndex.includes('<link rel="canonical" href="https://lead-generation-clinet.vercel.app/" />')
    );
    assert.ok(
      distIndex.includes('<meta property="og:url" content="https://lead-generation-clinet.vercel.app/" />')
    );
    assert.ok(
      distIndex.includes(
        '<meta property="og:image" content="https://lead-generation-clinet.vercel.app/muktiva-og.jpg" />'
      )
    );
    assert.ok(!distIndex.includes('twitter:description'));
    assert.ok(!distIndex.includes('fbevents.js'));
    assert.ok(!distIndex.includes('facebook.com/tr'));

    // Validate JSON-LD parses cleanly
    const ldMatch = distIndex.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    assert.ok(ldMatch);
    const ldJson = JSON.parse(ldMatch[1]);
    const types = ldJson['@graph'].map((node) => node['@type']);
    assert.deepEqual(types, ['Organization', 'WebSite', 'WebPage', 'Service', 'FAQPage']);
    const orgNode = ldJson['@graph'][0];
    assert.equal(orgNode.url, 'https://lead-generation-clinet.vercel.app');
    assert.equal(orgNode.logo.url, 'https://lead-generation-clinet.vercel.app/icon-512x512.png');

    // Static route HTML files & real 404.html
    for (const slug of [
      'apply',
      'privacy-policy',
      'terms-and-conditions',
      'cookie-policy',
      'accessibility',
      'acceptable-use',
    ]) {
      const htmlPath = path.join(DIST_DIR, `${slug}.html`);
      assert.ok(fs.existsSync(htmlPath), `Missing built route HTML: ${slug}.html`);
      const html = fs.readFileSync(htmlPath, 'utf8');
      assert.ok(
        html.includes(`https://lead-generation-clinet.vercel.app/${slug}`),
        `Missing canonical/og URL in ${slug}.html`
      );
      assert.ok(!html.includes('"@type": "FAQPage"'));
    }

    const notFoundHtml = fs.readFileSync(path.join(DIST_DIR, '404.html'), 'utf8');
    assert.ok(notFoundHtml.includes('<meta name="robots" content="noindex, nofollow" />'));
    assert.ok(!notFoundHtml.includes('rel="canonical"'));
    assert.ok(fs.existsSync(path.join(DIST_DIR, '.well-known', 'security.txt')));
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'robots.txt')));
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'sitemap.xml')));

    assert.equal(seoMetadata.getRouteMetadata('/unknown-page').robots, 'noindex, nofollow');
    assert.equal(
      seoMetadata.getRouteMetadata('/apply').canonicalUrl,
      'https://lead-generation-clinet.vercel.app/apply'
    );
  });

  it('4. optimizes brand images (WebP, explicit width/height, Footer lazy loading) and readable mobile typography', () => {
    const navbarHtml = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(Navbar))
    );
    assert.match(navbarHtml, /<picture/);
    assert.match(navbarHtml, /type="image\/webp"/);
    assert.match(navbarHtml, /width="36"/);
    assert.match(navbarHtml, /height="36"/);
    assert.match(navbarHtml, /loading="eager"/);

    const footerHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(PrivacyConsentProvider, null, React.createElement(Footer))
      )
    );
    assert.match(footerHtml, /loading="lazy"/);
    assert.match(footerHtml, /\(opens in a new tab\)/);
    assert.match(footerHtml, /href="\/cookie-policy"/);
    assert.match(footerHtml, /href="\/accessibility"/);
    assert.match(footerHtml, /href="\/acceptable-use"/);

    const homeHtml = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(HomePage))
    );
    assert.ok(!homeHtml.includes('text-[8px]'));
    assert.ok(!homeHtml.includes('text-[9px]'));
    assert.ok(!homeHtml.includes('text-[11px]'));
    assert.ok(!homeHtml.includes('2 steps'));
    assert.ok(homeHtml.includes('3 steps'));
    assert.ok(homeHtml.includes('CIBIL score guidance'));
    assert.ok(homeHtml.includes('after a bank rejection'));
  });

  it('5. renders legal/compliance routes and isolates public routes from portal auth session probes', () => {
    assert.equal(rolesModule.isPortalPathname('/'), false);
    assert.equal(rolesModule.isPortalPathname('/apply'), false);
    assert.equal(rolesModule.isPortalPathname('/dsa/dashboard'), true);
    assert.equal(rolesModule.isPortalPathname('/super-admin/login'), true);

    const cookieHtml = renderAtRoute('/cookie-policy');
    assert.match(cookieHtml, /Cookie &amp; Tracking Technologies Policy/);
    assert.match(cookieHtml, /G-QJ0G2K0TYP/);
    assert.match(cookieHtml, /1544828377479579/);

    const accessibilityHtml = renderAtRoute('/accessibility');
    assert.match(accessibilityHtml, /Accessibility Statement/);
    assert.match(accessibilityHtml, /WCAG.*2\.2 Level AA/);

    const acceptableUseHtml = renderAtRoute('/acceptable-use');
    assert.match(acceptableUseHtml, /Acceptable Use Policy &amp; Copyright Notice/);
    assert.match(acceptableUseHtml, /hunchmind\.contact@gmail\.com/);

    const notFoundHtml = renderAtRoute('/definitely-does-not-exist');
    assert.match(notFoundHtml, /404/);
    assert.match(notFoundHtml, /We couldn&#x27;t find that page/);
  });
});
