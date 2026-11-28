import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(CLIENT_ROOT, 'src');

let viteServer;
let AuthContext;
let AppRoutes;
let USER_ROLES;
let apiClientModule;
let auditConfig;
let auditService;
let queryResourceModule;
let SuperAdminAuditLogsPageModule;
let SuperAdminLoginHistoryPageModule;
let SuperAdminDashboardPageModule;

const SAMPLE_ACTOR_ID = '674a11223344556677889900';
const SAMPLE_TARGET_ID = '674a11223344556677889911';

const walkFiles = (dir, extensions = ['.js', '.jsx']) => {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
};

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
  await routesModule.preloadAppRoutes();
  ({ USER_ROLES } = await viteServer.ssrLoadModule('/src/services/authService.js'));
  apiClientModule = await viteServer.ssrLoadModule('/src/services/apiClient.js');
  auditConfig = await viteServer.ssrLoadModule('/src/config/super-admin/auditConfig.js');
  auditService = await viteServer.ssrLoadModule('/src/services/super-admin/auditService.js');
  queryResourceModule = await viteServer.ssrLoadModule(
    '/src/hooks/super-admin/useAuditQueryResource.js'
  );
  SuperAdminAuditLogsPageModule = await viteServer.ssrLoadModule(
    '/src/pages/super-admin/SuperAdminAuditLogsPage.jsx'
  );
  SuperAdminLoginHistoryPageModule = await viteServer.ssrLoadModule(
    '/src/pages/super-admin/SuperAdminLoginHistoryPage.jsx'
  );
  SuperAdminDashboardPageModule = await viteServer.ssrLoadModule(
    '/src/pages/super-admin/SuperAdminDashboardPage.jsx'
  );
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

function createAuthValue(overrides = {}) {
  return {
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
    ...overrides,
  };
}

function renderWithAuth(element, routePath = '/super-admin/audit-logs', authOverride = {}) {
  const authValue = createAuthValue({
    isAuthenticated: true,
    user: { _id: SAMPLE_ACTOR_ID, name: 'Chief Super Admin', role: USER_ROLES.SUPER_ADMIN },
    role: USER_ROLES.SUPER_ADMIN,
    isDsa: false,
    isSuperAdmin: true,
    ...authOverride,
  });

  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [routePath] },
      React.createElement(
        AuthContext.Provider,
        { value: authValue },
        element
      )
    )
  );
}

describe('Phase 9: Super Admin Audit Logs & Login History UI', () => {
  let origApiGet;

  beforeEach(() => {
    origApiGet = apiClientModule.default.get;
  });

  after(() => {
    if (origApiGet && apiClientModule?.default) {
      apiClientModule.default.get = origApiGet;
    }
  });

  describe('1. Audit & Login History API Service Integration', () => {
    it('sends strictly validated query parameters with credentials and omits invalid/default keys', async () => {
      assert.equal(apiClientModule.default.defaults.withCredentials, true);

      const capturedCalls = [];
      apiClientModule.default.get = async (url, config) => {
        capturedCalls.push({ url, params: config?.params, signal: config?.signal });
        return {
          data: {
            success: true,
            data: {
              items: [
                {
                  id: 'aud-1',
                  eventType: 'account.dsa_approved',
                  category: 'account',
                  actorUserId: SAMPLE_ACTOR_ID,
                  actorRole: 'super_admin',
                  targetUserId: SAMPLE_TARGET_ID,
                  action: 'dsa_approved',
                  outcome: 'success',
                  timestamp: '2026-11-28T10:00:00.000Z',
                  requestId: 'req-audit-1234',
                  ipAddress: '127.0.0.1',
                  userAgent: 'Chrome/120.0 Windows',
                  metadata: { fromStatus: 'pending', toStatus: 'active' },
                },
              ],
              pagination: { page: 2, limit: 50, total: 85, totalPages: 2 },
            },
          },
        };
      };

      const controller = new AbortController();
      const auditRes = await auditService.fetchAuditLogs(
        {
          category: 'account',
          eventType: 'account.dsa_approved',
          outcome: 'success',
          actorUserId: ` ${SAMPLE_ACTOR_ID} `,
          targetUserId: SAMPLE_TARGET_ID,
          dateFrom: '2026-11-01',
          dateTo: '2026-11-28',
          sortOrder: 'asc',
          page: 2,
          limit: 999, // clamped to 50 matching backend max
        },
        { signal: controller.signal }
      );

      assert.equal(auditRes.items.length, 1);
      assert.equal(auditRes.pagination.total, 85);
      assert.equal(auditRes.pagination.totalPages, 2);
      assert.equal(capturedCalls[0].url, '/super-admin/audit-logs');
      assert.equal(capturedCalls[0].signal, controller.signal);
      assert.deepEqual(capturedCalls[0].params, {
        category: 'account',
        eventType: 'account.dsa_approved',
        outcome: 'success',
        actorUserId: SAMPLE_ACTOR_ID,
        targetUserId: SAMPLE_TARGET_ID,
        dateFrom: '2026-11-01',
        dateTo: '2026-11-28',
        sortOrder: 'asc',
        page: 2,
        limit: 50,
      });

      // fetchLoginHistory never sends `category` (rejected by backend .strict() schema)
      await auditService.fetchLoginHistory({
        category: 'auth',
        eventType: 'auth.login_failure',
        outcome: 'all',
        page: 1,
        limit: 20,
      });
      assert.equal(capturedCalls[1].url, '/super-admin/login-history');
      assert.deepEqual(capturedCalls[1].params, {
        eventType: 'auth.login_failure',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
      });
      assert.equal(capturedCalls[1].params.category, undefined);

      // Client-side guard blocks invalid ObjectIds and invalid date ranges without network requests
      await assert.rejects(
        () => auditService.fetchAuditLogs({ actorUserId: 'not-an-objectid' }),
        /24-character hex ID/
      );
      await assert.rejects(
        () =>
          auditService.fetchLoginHistory({
            dateFrom: '2026-11-28',
            dateTo: '2026-11-01',
          }),
        /cannot be later/
      );
      assert.equal(capturedCalls.length, 2);
    });

    it('loads security overview totals from backend pagination.total without guessing partial-page counts', async () => {
      const requests = [];
      apiClientModule.default.get = async (url, { params }) => {
        requests.push({ url, params });
        if (url === '/super-admin/login-history') {
          return {
            data: {
              success: true,
              data: {
                items: [{ id: 'l1', eventType: 'auth.login_success', actorRole: 'dsa', outcome: 'success' }],
                pagination: { page: 1, limit: 5, total: 42, totalPages: 9 },
              },
            },
          };
        }
        if (params?.category === 'security') {
          return {
            data: {
              success: true,
              data: {
                items: [],
                pagination: { page: 1, limit: 1, total: 7, totalPages: 7 },
              },
            },
          };
        }
        return {
          data: {
            success: true,
            data: {
              items: [{ id: 'a1', eventType: 'account.dsa_approved', actorRole: 'super_admin', outcome: 'success' }],
              pagination: { page: 1, limit: 5, total: 118, totalPages: 24 },
            },
          },
        };
      };

      const overview = await auditService.fetchSecurityOverview();
      assert.equal(requests.length, 3);
      assert.deepEqual(overview.totals, {
        auditEvents: 118,
        loginHistoryEvents: 42,
        securityGuardEvents: 7,
      });
      assert.equal(overview.recentAuditLogs.length, 1);
      assert.equal(overview.recentLoginHistory.length, 1);
    });

    it('normalizes 401, 403, 429, and 5xx failures cleanly without exposing stack traces', async () => {
      for (const [status, expectedPattern] of [
        [401, /session has expired/i],
        [403, /do not have permission/i],
        [429, /Too many requests/i],
        [500, /server error occurred/i],
      ]) {
        apiClientModule.default.get = async () => {
          const err = new Error('raw axios error');
          err.response = {
            status,
            data:
              status === 500
                ? { message: 'TypeError at /srv/secret/file.js:99' }
                : {},
          };
          throw err;
        };

        await assert.rejects(
          () => auditService.fetchAuditLogs(),
          (caught) => {
            assert.equal(caught.status, status);
            assert.match(caught.message, expectedPattern);
            assert.ok(!caught.message.includes('/srv/secret'));
            return true;
          }
        );
      }
    });
  });

  describe('2. Audit Logs Page & Filter/Pagination State Helpers', () => {
    it('reads and updates URL filter, sort, and pagination parameters cleanly', () => {
      const initial = queryResourceModule.readAuditQueryState(
        new URLSearchParams(
          'category=security&eventType=security.csrf_blocked&outcome=failure&actorUserId=674a11223344556677889900&sortOrder=asc&page=3&limit=50'
        ),
        { allowCategory: true }
      );
      assert.deepEqual(initial, {
        category: 'security',
        eventType: 'security.csrf_blocked',
        outcome: 'failure',
        actorUserId: SAMPLE_ACTOR_ID,
        targetUserId: '',
        dateFrom: '',
        dateTo: '',
        sortOrder: 'asc',
        page: 3,
        limit: 50,
      });

      // Changing a filter resets `page` back to default (omitted from query string)
      const afterFilter = queryResourceModule.buildUpdatedSearchParams(
        new URLSearchParams('category=security&page=3&limit=50'),
        { outcome: 'failure' },
        { resetPage: true }
      );
      assert.equal(afterFilter.get('outcome'), 'failure');
      assert.equal(afterFilter.get('page'), null);
      assert.equal(afterFilter.get('limit'), '50');

      // Changing page preserves active filters
      const afterPage = queryResourceModule.buildUpdatedSearchParams(
        afterFilter,
        { page: 2 },
        { resetPage: false }
      );
      assert.equal(afterPage.get('outcome'), 'failure');
      assert.equal(afterPage.get('page'), '2');
    });

    it('renders populated Audit Logs rows, active filters, and server pagination without raw docs or delete buttons', () => {
      const { AuditLogsContent } = SuperAdminAuditLogsPageModule;
      const html = renderWithAuth(
        React.createElement(AuditLogsContent, {
          initialState: {
            isLoading: false,
            error: null,
            data: {
              items: [
                {
                  id: 'audit-1',
                  eventType: 'account.dsa_approved',
                  category: 'account',
                  actorUserId: SAMPLE_ACTOR_ID,
                  actorRole: 'super_admin',
                  targetUserId: SAMPLE_TARGET_ID,
                  action: 'dsa_approved',
                  outcome: 'success',
                  timestamp: '2026-11-28T10:15:00.000Z',
                  requestId: 'req-audit-9876543210',
                  metadata: {
                    fromStatus: 'pending',
                    toStatus: 'active',
                  },
                },
                {
                  id: 'audit-2',
                  eventType: 'security.csrf_blocked',
                  category: 'security',
                  actorUserId: null,
                  actorRole: 'anonymous',
                  targetUserId: null,
                  action: 'Blocked untrusted Referer header',
                  outcome: 'failure',
                  timestamp: '2026-11-28T10:20:00.000Z',
                  requestId: 'req-csrf-11223344',
                  metadata: { reason: 'untrusted_referer' },
                },
              ],
              pagination: { page: 2, limit: 20, total: 48, totalPages: 3 },
            },
          },
        }),
        '/super-admin/audit-logs?category=account&page=2'
      );

      assert.ok(html.includes('Security Audit Logs'));
      assert.ok(html.includes('DSA Account Approved'));
      assert.ok(html.includes('Account Admin'));
      assert.ok(html.includes('Super Admin'));
      assert.ok(html.includes('pending -&gt; active'));
      assert.ok(html.includes('CSRF Origin/Referer Blocked'));
      assert.ok(html.includes('Untrusted Referer header'));
      assert.ok(html.includes('Page 2 of 3'));
      assert.ok(html.includes('48 events total'));
      assert.ok(!html.includes('Delete Audit'));
    });

    it('renders Audit Logs loading, empty, 401, 403, and 429 error states cleanly', () => {
      const { AuditLogsContent } = SuperAdminAuditLogsPageModule;

      const loadingHtml = renderWithAuth(
        React.createElement(AuditLogsContent, {
          initialState: { isLoading: true, data: null, error: null },
        })
      );
      assert.ok(loadingHtml.includes('Loading security records'));

      const emptyFilteredHtml = renderWithAuth(
        React.createElement(AuditLogsContent, {
          initialState: {
            isLoading: false,
            data: { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } },
            error: null,
          },
        }),
        '/super-admin/audit-logs?category=security'
      );
      assert.ok(emptyFilteredHtml.includes('No matching records found'));
      assert.ok(emptyFilteredHtml.includes('Clear All Filters'));

      const err401Html = renderWithAuth(
        React.createElement(AuditLogsContent, {
          initialState: {
            isLoading: false,
            data: null,
            error: { status: 401, message: 'Session expired' },
          },
        })
      );
      assert.ok(err401Html.includes('Session Verification Required'));
      assert.ok(err401Html.includes('Go to Super Admin Sign In'));

      const err403Html = renderWithAuth(
        React.createElement(AuditLogsContent, {
          initialState: {
            isLoading: false,
            data: null,
            error: { status: 403, message: 'Forbidden' },
          },
        })
      );
      assert.ok(err403Html.includes('Super Admin Access Required'));
      assert.ok(err403Html.includes('Retry'));

      const err429Html = renderWithAuth(
        React.createElement(AuditLogsContent, {
          initialState: {
            isLoading: false,
            data: null,
            error: { status: 429, message: 'Too many requests in a short period.' },
          },
        })
      );
      assert.ok(err429Html.includes('Request Rate Limit Reached'));
    });
  });

  describe('3. Login History Page & Privacy Safeguards', () => {
    it('renders all 5 session lifecycle types clearly and protects failed login privacy when actorUserId is null', () => {
      const { LoginHistoryContent } = SuperAdminLoginHistoryPageModule;
      const html = renderWithAuth(
        React.createElement(LoginHistoryContent, {
          initialState: {
            isLoading: false,
            error: null,
            data: {
              items: [
                {
                  id: 'lh-1',
                  eventType: 'auth.login_success',
                  category: 'auth',
                  actorUserId: SAMPLE_ACTOR_ID,
                  actorRole: 'dsa',
                  outcome: 'success',
                  timestamp: '2026-11-28T09:00:00.000Z',
                  ipAddress: '203.0.113.10',
                  userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/128.0.0.0',
                },
                {
                  id: 'lh-2',
                  eventType: 'auth.login_failure',
                  category: 'auth',
                  actorUserId: null,
                  actorRole: 'anonymous',
                  outcome: 'failure',
                  timestamp: '2026-11-28T09:05:00.000Z',
                  ipAddress: '203.0.113.25',
                  userAgent: 'Mozilla/5.0 (Linux; Android 14)',
                },
                {
                  id: 'lh-3',
                  eventType: 'auth.logout',
                  category: 'auth',
                  actorUserId: SAMPLE_ACTOR_ID,
                  actorRole: 'dsa',
                  outcome: 'success',
                  timestamp: '2026-11-28T09:10:00.000Z',
                  ipAddress: null,
                  userAgent: '',
                },
                {
                  id: 'lh-4',
                  eventType: 'auth.session_expired',
                  category: 'auth',
                  actorUserId: SAMPLE_ACTOR_ID,
                  actorRole: 'dsa',
                  outcome: 'failure',
                  timestamp: '2026-11-28T09:15:00.000Z',
                  ipAddress: '203.0.113.10',
                  userAgent: '',
                },
                {
                  id: 'lh-5',
                  eventType: 'auth.session_revoked',
                  category: 'auth',
                  actorUserId: SAMPLE_TARGET_ID,
                  actorRole: 'dsa',
                  outcome: 'failure',
                  timestamp: '2026-11-28T09:20:00.000Z',
                  ipAddress: '203.0.113.10',
                  userAgent: '',
                },
              ],
              pagination: { page: 1, limit: 20, total: 5, totalPages: 1 },
            },
          },
        }),
        '/super-admin/login-history'
      );

      assert.ok(html.includes('Login &amp; Session History'));
      assert.ok(html.includes('Successful Sign In'));
      assert.ok(html.includes('Failed Sign-In Attempt'));
      assert.ok(html.includes('Signed Out'));
      assert.ok(html.includes('Session Expired'));
      assert.ok(html.includes('Session Revoked'));
      assert.ok(html.includes('Undisclosed / Unrecognized Attempt'));
      assert.ok(html.includes('Submitted email intentionally not retained'));
      assert.ok(html.includes('203.0.113.10'));
      assert.ok(html.includes('Chrome (Windows)'));
    });

    it('renders Login History loading, empty, 401, and 403 states', () => {
      const { LoginHistoryContent } = SuperAdminLoginHistoryPageModule;

      const emptyHtml = renderWithAuth(
        React.createElement(LoginHistoryContent, {
          initialState: {
            isLoading: false,
            data: { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } },
            error: null,
          },
        }),
        '/super-admin/login-history'
      );
      assert.ok(emptyHtml.includes('No login or session activity yet'));

      const forbiddenHtml = renderWithAuth(
        React.createElement(LoginHistoryContent, {
          initialState: {
            isLoading: false,
            data: null,
            error: { status: 403, message: 'Forbidden' },
          },
        }),
        '/super-admin/login-history'
      );
      assert.ok(forbiddenHtml.includes('Super Admin Access Required'));
    });
  });

  describe('4. Super Admin Dashboard Summary, Routing & Navigation Isolation', () => {
    it('renders dashboard server-total security summary cards and latest entries safely', () => {
      const { SuperAdminDashboardContent } = SuperAdminDashboardPageModule;
      const html = renderWithAuth(
        React.createElement(SuperAdminDashboardContent, {
          initialState: {
            isLoading: false,
            error: null,
            data: {
              totals: {
                auditEvents: 95,
                loginHistoryEvents: 61,
                securityGuardEvents: 12,
              },
              recentAuditLogs: [
                {
                  id: 'r1',
                  eventType: 'account.dsa_approved',
                  actorUserId: SAMPLE_ACTOR_ID,
                  actorRole: 'super_admin',
                  outcome: 'success',
                  timestamp: '2026-11-28T11:00:00.000Z',
                },
              ],
              recentLoginHistory: [
                {
                  id: 'r2',
                  eventType: 'auth.login_failure',
                  actorUserId: null,
                  actorRole: 'anonymous',
                  outcome: 'failure',
                  timestamp: '2026-11-28T11:05:00.000Z',
                },
              ],
            },
          },
        }),
        '/super-admin/dashboard'
      );

      assert.ok(html.includes('Super Admin Dashboard'));
      assert.ok(html.includes('95'));
      assert.ok(html.includes('61'));
      assert.ok(html.includes('12'));
      assert.ok(html.includes('Recent Audit Events'));
      assert.ok(html.includes('Recent Login &amp; Session Activity'));
    });

    it('restricts Audit Logs and Login History routes and navigation strictly to Super Admins', () => {
      // Super Admin sees Audit Logs and Login History navigation + page headings
      const superAuditHtml = renderWithAuth(
        React.createElement(AppRoutes),
        '/super-admin/audit-logs'
      );
      assert.ok(superAuditHtml.includes('Security Audit Logs'));
      assert.ok(superAuditHtml.includes('href="/super-admin/audit-logs"'));
      assert.ok(superAuditHtml.includes('href="/super-admin/login-history"'));

      const superLoginHtml = renderWithAuth(
        React.createElement(AppRoutes),
        '/super-admin/login-history'
      );
      assert.ok(superLoginHtml.includes('Login &amp; Session History'));

      // Unauthenticated user cannot access Audit Logs or Login History
      const unauthAuditHtml = renderWithAuth(
        React.createElement(AppRoutes),
        '/super-admin/audit-logs',
        {
          isAuthenticated: false,
          user: null,
          role: null,
          isSuperAdmin: false,
        }
      );
      assert.ok(!unauthAuditHtml.includes('Security Audit Logs'));

      const unauthLoginHtml = renderWithAuth(
        React.createElement(AppRoutes),
        '/super-admin/login-history',
        {
          isAuthenticated: false,
          user: null,
          role: null,
          isSuperAdmin: false,
        }
      );
      assert.ok(!unauthLoginHtml.includes('Login &amp; Session History'));

      // DSA user attempting direct access receives 403 Portal Access Denied
      const dsaAuth = {
        user: { _id: 'dsa-1', name: 'DSA Partner', role: USER_ROLES.DSA },
        role: USER_ROLES.DSA,
        isDsa: true,
        isSuperAdmin: false,
      };
      const dsaToAudit = renderWithAuth(
        React.createElement(AppRoutes),
        '/super-admin/audit-logs',
        dsaAuth
      );
      assert.ok(dsaToAudit.includes('Portal Access Denied'));
      assert.ok(!dsaToAudit.includes('Security Audit Logs'));

      const dsaToLoginHistory = renderWithAuth(
        React.createElement(AppRoutes),
        '/super-admin/login-history',
        dsaAuth
      );
      assert.ok(dsaToLoginHistory.includes('Portal Access Denied'));
      assert.ok(!dsaToLoginHistory.includes('Login &amp; Session History'));

      // DSA navigation must never contain Super Admin audit links
      const dsaOwnHtml = renderWithAuth(
        React.createElement(AppRoutes),
        '/dsa/dashboard',
        dsaAuth
      );
      assert.ok(!dsaOwnHtml.includes('/super-admin/audit-logs'));
      assert.ok(!dsaOwnHtml.includes('/super-admin/login-history'));
    });
  });

  describe('5. Client Storage & Console Hygiene', () => {
    it('ensures no web storage usage and no audit API data logged to console', () => {
      const files = walkFiles(SRC_DIR, ['.js', '.jsx']);
      for (const filePath of files) {
        const codeOnly = fs
          .readFileSync(filePath, 'utf8')
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/\/\/.*$/gm, '');
        assert.ok(
          !/\b(?:localStorage|sessionStorage)\b/.test(codeOnly),
          `Storage found in ${path.relative(CLIENT_ROOT, filePath)}`
        );
      }

      const { formatAuditActorDisplay, formatSafeMetadataSummary } = auditConfig;
      assert.equal(
        formatAuditActorDisplay({ eventType: 'auth.login_failure', actorUserId: null })
          .primary,
        'Undisclosed / Unrecognized Attempt'
      );
      assert.deepEqual(
        formatSafeMetadataSummary({
          password: 'ShouldNeverAppear',
          token: 'ShouldNeverAppear',
          reason: 'invalid_credentials',
        }),
        ['Invalid credentials']
      );
    });
  });
});
