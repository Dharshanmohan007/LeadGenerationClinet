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
const SRC_DIR = path.join(CLIENT_ROOT, 'src');
const DIST_DIR = path.join(CLIENT_ROOT, 'dist');

let viteServer;
let AuthContext;
let AppRoutes;
let USER_ROLES;
let urlSecurity;
let partnerNotice;
let apiClientModule;
let analyticsModule;
let viteConfigModule;

const walkFiles = (dir, extensions = null) => {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, extensions));
    } else if (!extensions || extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
};

before(async () => {
  const viteConfigHref = pathToFileURL(
    path.join(CLIENT_ROOT, 'vite.config.js')
  ).href;
  viteConfigModule = (await import(viteConfigHref)).default;

  viteServer = await createServer({
    root: CLIENT_ROOT,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
    configFile: false,
    plugins: viteConfigModule.plugins,
  });

  ({ AuthContext } = await viteServer.ssrLoadModule('/src/context/AuthContext.jsx'));
  const routesModule = await viteServer.ssrLoadModule('/src/routes/AppRoutes.jsx');
  AppRoutes = routesModule.default;
  await routesModule.preloadAppRoutes();
  ({ USER_ROLES } = await viteServer.ssrLoadModule('/src/services/authService.js'));
  urlSecurity = await viteServer.ssrLoadModule('/src/utils/urlSecurity.js');
  partnerNotice = await viteServer.ssrLoadModule('/src/utils/partnerNotice.js');
  apiClientModule = await viteServer.ssrLoadModule('/src/services/apiClient.js');
  analyticsModule = await viteServer.ssrLoadModule('/src/services/analytics.js');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

const renderAtPath = (routePath, authOverride = {}) => {
  const defaultAuth = {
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
        { value: defaultAuth },
        React.createElement(AppRoutes)
      )
    )
  );
};

describe('Phase 7: Frontend Security Hardening & Production Build Protection', () => {
  it('validates external URLs and internal redirects against XSS schemes and open redirects', () => {
    const {
      sanitizeExternalUrl,
      getSafeTelegramLinkingUrl,
      getSafeInternalRedirectPath,
      SAFE_EXTERNAL_LINK_REL,
    } = urlSecurity;

    assert.equal(SAFE_EXTERNAL_LINK_REL, 'noopener noreferrer');

    // Dangerous URL schemes and malformed inputs must be rejected
    for (const badUrl of [
      '',
      'javascript:alert(1)',
      '  JaVaScRiPt:alert(document.cookie)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///c:/windows/win.ini',
      '//evil.example.com/phish',
      'http://insecure.example.com/notice',
      'not a url',
    ]) {
      assert.equal(sanitizeExternalUrl(badUrl), '', `Should reject ${badUrl}`);
    }

    // Valid HTTPS URL passes cleanly
    assert.equal(
      sanitizeExternalUrl('https://lead-generation-clinet.vercel.app/privacy-policy'),
      'https://lead-generation-clinet.vercel.app/privacy-policy'
    );

    // Telegram linking URL allowlist strictly requires https + official Telegram domain
    assert.equal(
      getSafeTelegramLinkingUrl('https://t.me/Leadgeneration_Notification_Bot?start=abc123'),
      'https://t.me/Leadgeneration_Notification_Bot?start=abc123'
    );
    assert.equal(
      getSafeTelegramLinkingUrl('https://telegram.me/testbot?start=xyz'),
      'https://telegram.me/testbot?start=xyz'
    );
    assert.equal(getSafeTelegramLinkingUrl('http://t.me/testbot'), '');
    assert.equal(getSafeTelegramLinkingUrl('https://t.me.evil.com/phish'), '');
    assert.equal(getSafeTelegramLinkingUrl('javascript:alert(1)'), '');

    // Open redirect & cross-portal redirect prevention
    assert.equal(
      getSafeInternalRedirectPath('/dsa/enquiries/website', '/dsa/dashboard', '/dsa'),
      '/dsa/enquiries/website'
    );
    assert.equal(
      getSafeInternalRedirectPath('//evil.com/login', '/dsa/dashboard', '/dsa'),
      '/dsa/dashboard'
    );
    assert.equal(
      getSafeInternalRedirectPath('https://evil.com', '/dsa/dashboard', '/dsa'),
      '/dsa/dashboard'
    );
    assert.equal(
      getSafeInternalRedirectPath('/super-admin/admins', '/dsa/dashboard', '/dsa'),
      '/dsa/dashboard'
    );
    assert.equal(
      getSafeInternalRedirectPath('/dsa/dashboard', '/super-admin/dashboard', '/super-admin'),
      '/super-admin/dashboard'
    );
    assert.equal(partnerNotice.getPartnerNoticeConfig().noticeUrl, null);
    assert.equal(
      partnerNotice.getPartnerNoticeConfig({
        VITE_LENDING_PARTNER_NAME: 'Verified Partner',
        VITE_LENDING_PARTNER_NOTICE_URL: 'javascript:alert(1)',
      }).noticeUrl,
      ''
    );
    assert.equal(
      partnerNotice.getPartnerNoticeConfig({
        VITE_LENDING_PARTNER_NAME: 'Verified Partner',
        VITE_LENDING_PARTNER_NOTICE_URL: 'https://partner.example.com/privacy',
      }).noticeUrl,
      'https://partner.example.com/privacy'
    );
  });

  it('keeps browser storage token-free, gates console diagnostics cleanly, and secures target=_blank anchors', () => {
    const sourceFiles = walkFiles(SRC_DIR, ['.js', '.jsx']);
    assert.ok(sourceFiles.length > 20);

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      const codeOnly = content
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');

      assert.ok(
        !/\b(?:localStorage|sessionStorage)\b/.test(codeOnly),
        `Browser web storage must not be used in ${path.relative(CLIENT_ROOT, filePath)}`
      );
      assert.ok(
        !/\bdocument\.cookie\b/.test(codeOnly),
        `document.cookie must not be accessed in ${path.relative(CLIENT_ROOT, filePath)}`
      );
      assert.ok(
        !/\bdangerouslySetInnerHTML\b|\beval\s*\(|\bnew Function\b/.test(codeOnly),
        `Unsafe DOM/eval sink found in ${path.relative(CLIENT_ROOT, filePath)}`
      );

      // Every console.* call in src/ must remain dev-only (guarded inside if (import.meta.env?.DEV ...))
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (/\bconsole\.(?:log|warn|error|debug|info)\b/.test(line)) {
          const contextWindow = lines.slice(Math.max(0, idx - 5), idx + 1).join('\n');
          assert.ok(
            contextWindow.includes('import.meta.env?.DEV') ||
              contextWindow.includes('import.meta.env.DEV'),
            `Production console statement found at ${path.relative(CLIENT_ROOT, filePath)}:${idx + 1}`
          );
          assert.ok(
            !/response\??\.data|password|token|cookie/i.test(line),
            `Sensitive data logged to console at ${path.relative(CLIENT_ROOT, filePath)}:${idx + 1}`
          );
        }
      });

      // Any anchor with target="_blank" must carry rel protection
      if (/target=["']_blank["']/.test(content)) {
        assert.ok(
          content.includes('rel="noopener noreferrer"') ||
            content.includes('rel={SAFE_EXTERNAL_LINK_REL}'),
          `target="_blank" anchor missing noopener noreferrer in ${path.relative(CLIENT_ROOT, filePath)}`
        );
      }
    }
  });

  it('enforces withCredentials, consistent HTTP/rate-limit/network errors, stack hiding, and GA4 PII sanitization', () => {
    const apiClient = apiClientModule.default;
    const {
      normalizeApiBaseUrl,
      extractApiErrorMessage,
      sanitizeClientErrorMessage,
      toApiError,
    } = apiClientModule;

    // Cookie-based authentication defaults preserved
    assert.equal(apiClient.defaults.withCredentials, true);
    assert.equal(apiClient.defaults.headers['Content-Type'], 'application/json');

    assert.equal(
      normalizeApiBaseUrl('https://lead-gen-server-beta.vercel.app'),
      'https://lead-generation-server-beta.vercel.app'.replace(
        'lead-generation-server-beta',
        'lead-gen-server-beta'
      ) + '/api'
    );

    // Consistent safe HTTP status handling
    assert.equal(
      extractApiErrorMessage({ response: { status: 401, data: {} } }),
      'Your session has expired or your credentials could not be verified. Please sign in again.'
    );
    assert.equal(
      extractApiErrorMessage({ response: { status: 403, data: {} } }),
      'You do not have permission to perform this action.'
    );
    assert.equal(
      extractApiErrorMessage({ response: { status: 422, data: {} } }),
      'Please check the submitted details and try again.'
    );
    assert.equal(
      extractApiErrorMessage({ response: { status: 429, data: {} } }),
      'Too many requests in a short period. Please wait a moment and try again.'
    );
    assert.equal(
      extractApiErrorMessage({
        response: {
          status: 500,
          data: { message: 'TypeError: Cannot read properties at /app/src/server.js:42' },
        },
      }),
      'A server error occurred while processing your request. Please try again shortly.'
    );
    assert.equal(
      sanitizeClientErrorMessage('Error: crash\n    at Object.<anonymous> (index.js:10:2)'),
      ''
    );
    assert.equal(
      sanitizeClientErrorMessage('mongodb+srv://user:secret@cluster0.example.net/db'),
      ''
    );
    assert.equal(sanitizeClientErrorMessage('<!DOCTYPE html><html>502</html>'), '');

    const rateLimitErr = toApiError({
      response: {
        status: 429,
        data: { message: 'Too many sign-in attempts. Please wait 15 minutes.' },
      },
    });
    assert.equal(rateLimitErr.status, 429);
    assert.equal(
      rateLimitErr.message,
      'Too many sign-in attempts. Please wait 15 minutes.'
    );

    // Timeout and network fallbacks
    assert.ok(
      extractApiErrorMessage({ code: 'ECONNABORTED' }).includes('timed out')
    );

    // Analytics path/param PII stripping
    assert.equal(
      analyticsModule.sanitizeAnalyticsPath('/dsa/reset-password/secretResetToken123'),
      '/dsa/reset-password/:token'
    );
    assert.equal(
      analyticsModule.sanitizeAnalyticsPath(
        '/dsa/enquiries/507f1f77bcf86cd799439021',
        '?search=Rohan+9876543210&source=website'
      ),
      '/dsa/enquiries/:id?source=website'
    );
    const cleanParams = analyticsModule.sanitizeEventParams({
      source: 'website',
      email: 'customer@example.com',
      method: '9876543210',
      page_category: 'admin',
    });
    assert.deepEqual(cleanParams, { source: 'website', page_category: 'admin' });
  });

  it('isolates protected DSA and Super Admin routes across refresh, unauthenticated, expired, and cross-role states', () => {
    // 1. Page refresh while session verification is running never exposes protected dashboard
    const checkingHtml = renderAtPath('/dsa/dashboard', {
      isCheckingAuth: true,
      isAuthenticated: false,
      user: null,
    });
    assert.ok(checkingHtml.includes('Verifying your session...'));
    assert.ok(!checkingHtml.includes('DSA Dashboard'));

    // 2. Unauthenticated visitor cannot render DSA or Super Admin dashboards
    const unauthDsaHtml = renderAtPath('/dsa/dashboard', {
      isCheckingAuth: false,
      isAuthenticated: false,
      user: null,
    });
    assert.ok(!unauthDsaHtml.includes('Welcome'));
    assert.ok(!unauthDsaHtml.includes('Total Enquiries'));

    const unauthAdminHtml = renderAtPath('/super-admin/admins', {
      isCheckingAuth: false,
      isAuthenticated: false,
      user: null,
    });
    assert.ok(!unauthAdminHtml.includes('DSA &amp; Admin Account Management'));

    // 3. DSA user cannot access Super Admin pages (403 Portal Access Denied)
    const dsaUser = { _id: '1', name: 'DSA User', role: USER_ROLES.DSA };
    const dsaToAdminHtml = renderAtPath('/super-admin/dashboard', {
      isCheckingAuth: false,
      isAuthenticated: true,
      user: dsaUser,
      role: USER_ROLES.DSA,
      isDsa: true,
      isSuperAdmin: false,
    });
    assert.ok(dsaToAdminHtml.includes('Portal Access Denied'));
    assert.ok(dsaToAdminHtml.includes('403'));
    assert.ok(!dsaToAdminHtml.includes('Company Administration'));

    // Authenticated DSA can render DSA dashboard
    const dsaOwnHtml = renderAtPath('/dsa/dashboard', {
      isCheckingAuth: false,
      isAuthenticated: true,
      user: dsaUser,
      role: USER_ROLES.DSA,
      isDsa: true,
      isSuperAdmin: false,
    });
    assert.ok(dsaOwnHtml.includes('DSA Dashboard'));

    // 4. Super Admin user cannot access DSA-only pages (403 Portal Access Denied)
    const superUser = { _id: '2', name: 'Super Admin', role: USER_ROLES.SUPER_ADMIN };
    const adminToDsaHtml = renderAtPath('/dsa/enquiries/website', {
      isCheckingAuth: false,
      isAuthenticated: true,
      user: superUser,
      role: USER_ROLES.SUPER_ADMIN,
      isDsa: false,
      isSuperAdmin: true,
    });
    assert.ok(adminToDsaHtml.includes('Portal Access Denied'));
    assert.ok(!adminToDsaHtml.includes('Website Enquiries'));

    // Authenticated Super Admin can render Super Admin dashboard
    const adminOwnHtml = renderAtPath('/super-admin/dashboard', {
      isCheckingAuth: false,
      isAuthenticated: true,
      user: superUser,
      role: USER_ROLES.SUPER_ADMIN,
      isDsa: false,
      isSuperAdmin: true,
    });
    assert.ok(adminOwnHtml.includes('Super Admin Dashboard'));

    // 5. Expired / logged-out state on /dsa/login displays session-expired alert safely
    const expiredLoginHtml = renderAtPath('/dsa/login', {
      isCheckingAuth: false,
      isAuthenticated: false,
      sessionExpired: true,
      user: null,
    });
    assert.ok(expiredLoginHtml.includes('Your previous session expired'));
  });

  it('verifies production build config disables source maps, enables minification, and leaks zero backend secrets in dist/', () => {
    assert.equal(viteConfigModule.envPrefix, 'VITE_');
    assert.equal(viteConfigModule.build?.sourcemap, false);
    assert.ok(viteConfigModule.build?.minify !== false);

    assert.ok(fs.existsSync(DIST_DIR), 'Frontend dist/ build output must exist');
    const distFiles = walkFiles(DIST_DIR);
    assert.ok(distFiles.length > 0);

    // Zero .map source-map files and zero env/test files in dist/
    const sourceMaps = distFiles.filter((f) => f.endsWith('.map'));
    assert.deepEqual(sourceMaps, [], 'Production build must not emit source map files');

    const forbiddenFiles = distFiles.filter((f) =>
      /\.env|\.test\.js|atlas-credentials|LeadGen-Server/i.test(f)
    );
    assert.deepEqual(forbiddenFiles, [], 'No env/test/backend files allowed in dist/');

    // Inspect all generated JS, CSS, and HTML assets
    const textAssets = distFiles.filter((f) => /\.(js|css|html)$/i.test(f));
    assert.ok(textAssets.some((f) => f.endsWith('.js')));
    assert.ok(textAssets.some((f) => f.endsWith('.css')));

    for (const assetPath of textAssets) {
      const content = fs.readFileSync(assetPath, 'utf8');
      for (const secretMarker of [
        'MONGODB_URI',
        'mongodb+srv://',
        'TELEGRAM_BOT_TOKEN',
        'TELEGRAM_WEBHOOK_SECRET',
        'SMTP_PASS',
        'atlas-credentials',
      ]) {
        assert.ok(
          !content.includes(secretMarker),
          `Sensitive marker ${secretMarker} leaked into ${path.relative(CLIENT_ROOT, assetPath)}`
        );
      }
      if (assetPath.endsWith('.js')) {
        // Production bundle strips debug API Error / AuthContext dev diagnostics
        assert.ok(!content.includes('[API Error]'));
        assert.ok(!content.includes('[AuthContext]'));
        // Confirm JS asset is minified (contains no large unminified comment headers)
        assert.ok(!content.includes('VITE_API_BASE_URL must be set'));
      }
    }
  });
});
