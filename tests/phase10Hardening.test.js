import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(CLIENT_ROOT, 'dist');
const DIST_ASSETS_DIR = path.join(DIST_DIR, 'assets');

let viteServer;
let AuthContext;
let AppRoutes;
let preloadAppRoutes;
let USER_ROLES;

before(async () => {
  const viteConfig = (await import(new URL('../vite.config.js', import.meta.url).href))
    .default;

  viteServer = await createServer({
    root: CLIENT_ROOT,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
    configFile: false,
    plugins: viteConfig.plugins,
  });

  ({ AuthContext } = await viteServer.ssrLoadModule('/src/context/AuthContext.jsx'));
  const routesModule = await viteServer.ssrLoadModule('/src/routes/AppRoutes.jsx');
  AppRoutes = routesModule.default;
  preloadAppRoutes = routesModule.preloadAppRoutes;
  ({ USER_ROLES } = await viteServer.ssrLoadModule('/src/services/authService.js'));
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

function renderRoute(routePath, authOverride = {}) {
  const value = {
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
    ...authOverride,
  };

  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [routePath] },
      React.createElement(
        AuthContext.Provider,
        { value },
        React.createElement(AppRoutes)
      )
    )
  );
}

describe('Phase 10: External GA4 Bootstrap, CSP Report-Only & Route Code Splitting', () => {
  it('externalizes executable GA4 bootstrap without inline scripts while keeping Report-Only CSP', () => {
    const indexHtml = fs.readFileSync(
      path.join(CLIENT_ROOT, 'index.html'),
      'utf8'
    );
    const gaInitJs = fs.readFileSync(
      path.join(CLIENT_ROOT, 'public', 'ga-init.js'),
      'utf8'
    );
    const vercelJson = JSON.parse(
      fs.readFileSync(path.join(CLIENT_ROOT, 'vercel.json'), 'utf8')
    );

    // Every <script> tag in index.html must either carry `src=` or be type="application/ld+json"
    const scriptTags = [...indexHtml.matchAll(/<script\b([^>]*)>/gi)].map(
      (m) => m[1]
    );
    assert.ok(scriptTags.length >= 4);
    for (const attrs of scriptTags) {
      const hasSrc = /\bsrc\s*=/.test(attrs);
      const isJsonLd = /type\s*=\s*["']application\/ld\+json["']/i.test(attrs);
      assert.ok(
        hasSrc || isJsonLd,
        `Executable inline <script> tag found in index.html: <script${attrs}>`
      );
    }

    assert.ok(indexHtml.includes('src="/ga-init.js"'));
    assert.ok(indexHtml.includes('defer src="/ga-init.js"'));
    assert.ok(indexHtml.includes('defer src="/meta-pixel-init.js"'));
    assert.ok(gaInitJs.includes('https://www.googletagmanager.com/gtag/js?id='));
    assert.ok(gaInitJs.includes("G-QJ0G2K0TYP"));
    assert.ok(gaInitJs.includes("send_page_view: false"));
    assert.ok(gaInitJs.includes("window.__MUKTIVA_GA_ID__"));

    // Verify enforcing CSP is enabled alongside Report-Only Trusted Types staging
    const headers = vercelJson.headers?.[0]?.headers || [];
    const cspReportOnly = headers.find(
      (h) => h.key === 'Content-Security-Policy-Report-Only'
    );
    const cspEnforced = headers.find(
      (h) => h.key === 'Content-Security-Policy'
    );
    assert.ok(cspEnforced, 'Enforcing Content-Security-Policy header must exist');
    assert.ok(cspReportOnly, 'Staging Report-Only header for Trusted Types must exist');
    assert.ok(
      cspEnforced.value.includes("script-src 'self' https://www.googletagmanager.com")
    );
    const scriptSrcDirective = cspEnforced.value
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('script-src '));
    assert.deepEqual(scriptSrcDirective.split(/\s+/), [
      'script-src',
      "'self'",
      'https://www.googletagmanager.com',
      'https://connect.facebook.net',
    ]);

    // Verify built dist/ includes static ga-init.js and external index.html script tag
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'ga-init.js')));
    const distHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    assert.ok(distHtml.includes('/ga-init.js'));
    assert.ok(!distHtml.includes('apiClient-'));
  });

  it('implements Suspense lazy loading fallback, preserves RBAC guards before chunk load, and splits dist chunks', async () => {
    // 1. Before lazy routes load, auth and role guards still execute synchronously without revealing private content
    const dsaAuth = {
      user: { _id: '1', name: 'DSA', role: USER_ROLES.DSA },
      role: USER_ROLES.DSA,
      isAuthenticated: true,
      isDsa: true,
      isSuperAdmin: false,
    };
    const crossRoleHtml = renderRoute('/super-admin/audit-logs', dsaAuth);
    assert.ok(crossRoleHtml.includes('Portal Access Denied'));

    // Authorized Super Admin route displays Suspense Loader while lazy chunk is pending
    const superAuth = {
      user: { _id: '2', name: 'Admin', role: USER_ROLES.SUPER_ADMIN },
      role: USER_ROLES.SUPER_ADMIN,
      isAuthenticated: true,
      isDsa: false,
      isSuperAdmin: true,
    };
    const pendingLazyHtml = renderRoute('/super-admin/audit-logs', superAuth);
    assert.ok(pendingLazyHtml.includes('Loading page...'));

    // Public landing page `/` renders eagerly without Suspense wait
    const homeHtml = renderRoute('/');
    assert.ok(homeHtml.includes('MUKTIVA'));
    assert.ok(!homeHtml.includes('Loading page...'));

    // 2. After preloading lazy chunks (simulating browser chunk resolution / refresh), all portals render cleanly
    await preloadAppRoutes();
    const resolvedAuditHtml = renderRoute('/super-admin/audit-logs', superAuth);
    assert.ok(resolvedAuditHtml.includes('Security Audit Logs'));

    const resolvedLoginHistoryHtml = renderRoute(
      '/super-admin/login-history',
      superAuth
    );
    assert.ok(resolvedLoginHistoryHtml.includes('Login &amp; Session History'));

    const resolvedDsaHtml = renderRoute('/dsa/dashboard', dsaAuth);
    assert.ok(resolvedDsaHtml.includes('DSA Dashboard'));

    // 3. Verify Vite production build outputs code-split JS chunks in dist/assets/
    const jsAssets = fs
      .readdirSync(DIST_ASSETS_DIR)
      .filter((f) => f.endsWith('.js'));
    assert.ok(
      jsAssets.length >= 10,
      `Expected multiple code-split JS chunks, found ${jsAssets.length}`
    );
  });
});
