import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');

let viteServer;
let metaPixel;
let privacyConsent;
let usePageTrackingModule;
let ApplyPageModule;
let AdvertisingConsentManager;
let Footer;
let PrivacyPolicyPage;
let PrivacyConsentProvider;

const VALID_FORM_DATA = {
  name: 'Rohan Sharma',
  mobile: '9876543210',
  city: 'Bengaluru',
  employment: 'Salaried',
  income: '65000',
  company: 'Acme Tech Pvt Ltd',
  experience: '2–5 years',
  amount: '500000',
  emi: '4000',
  purpose: 'Personal expenses',
  consent: true,
};

function createDomEnvironment({ initialFbq } = {}) {
  const appendedScripts = [];
  const dataLayer = [];

  const mockDocument = {
    title: 'MUKTIVA | Personal Loan Enquiry',
    head: {
      appendChild(node) {
        appendedScripts.push(node);
        return node;
      },
    },
    createElement(tag) {
      return {
        tagName: String(tag).toUpperCase(),
        async: false,
        src: '',
        onerror: null,
      };
    },
    querySelector(selector) {
      if (selector.includes('connect.facebook.net/en_US/fbevents.js')) {
        return (
          appendedScripts.find(
            (script) =>
              typeof script.src === 'string' &&
              script.src.includes('connect.facebook.net/en_US/fbevents.js')
          ) || null
        );
      }
      return null;
    },
  };

  const mockWindow = {
    location: { origin: 'https://lead-generation-clinet.vercel.app' },
    dataLayer,
    gtag(...args) {
      dataLayer.push(args);
    },
    __MUKTIVA_GA_ID__: 'G-QJ0G2K0TYP',
    __MUKTIVA_GA_INITIALIZED_ID__: 'G-QJ0G2K0TYP',
  };

  if (initialFbq !== undefined) {
    mockWindow.fbq = initialFbq;
  }

  globalThis.window = mockWindow;
  globalThis.document = mockDocument;

  return { mockWindow, appendedScripts, dataLayer };
}

function createMemoryPersistenceAdapter(initialRecord = null) {
  let storedRecord = initialRecord;
  return {
    getStored() {
      return storedRecord;
    },
    storage: {
      async read() {
        return storedRecord;
      },
      async write(record) {
        storedRecord = record;
        return true;
      },
    },
  };
}

function renderWithConsent(routePath, element) {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [routePath] },
      React.createElement(PrivacyConsentProvider, null, element)
    )
  );
}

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

  metaPixel = await viteServer.ssrLoadModule('/src/services/metaPixel.js');
  privacyConsent = await viteServer.ssrLoadModule('/src/services/privacyConsent.js');
  usePageTrackingModule = await viteServer.ssrLoadModule(
    '/src/hooks/usePageTracking.js'
  );
  ApplyPageModule = await viteServer.ssrLoadModule('/src/pages/customer/ApplyPage.jsx');
  ({ default: AdvertisingConsentManager } = await viteServer.ssrLoadModule(
    '/src/components/common/AdvertisingConsentManager.jsx'
  ));
  ({ default: Footer } = await viteServer.ssrLoadModule(
    '/src/components/common/Footer.jsx'
  ));
  ({ default: PrivacyPolicyPage } = await viteServer.ssrLoadModule(
    '/src/pages/customer/PrivacyPolicyPage.jsx'
  ));
  ({ PrivacyConsentProvider } = await viteServer.ssrLoadModule(
    '/src/context/PrivacyConsentContext.jsx'
  ));
});

beforeEach(() => {
  metaPixel.resetMetaPixelStateForTesting();
  privacyConsent.resetAdvertisingConsentForTesting();
});

afterEach(() => {
  metaPixel.resetMetaPixelStateForTesting();
  privacyConsent.resetAdvertisingConsentForTesting();
  delete globalThis.window;
  delete globalThis.document;
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('Phase 11: Advertising Consent Management & Privacy Disclosure', () => {
  it('1. keeps Meta Pixel disabled when no consent decision exists', async () => {
    const fbqCalls = [];
    const { appendedScripts } = createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    const adapter = createMemoryPersistenceAdapter(null);

    const snapshot = await privacyConsent.hydrateAdvertisingConsent({
      storage: adapter.storage,
    });

    assert.equal(snapshot.hasLoaded, true);
    assert.equal(snapshot.decision, null);
    assert.equal(snapshot.isAccepted, false);
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);
    assert.equal(metaPixel.initializeMetaPixel(), false);
    assert.equal(metaPixel.trackMetaPageView({ path: '/' }), false);
    assert.equal(appendedScripts.length, 0);
    assert.equal(fbqCalls.length, 0);

    // Banner is rendered on public customer routes once hydration finishes with decision === null
    const bannerHtml = renderWithConsent('/', React.createElement(AdvertisingConsentManager));
    assert.match(bannerHtml, /Accept Advertising Cookies/);
    assert.match(bannerHtml, /Reject Advertising Cookies/);
    assert.match(bannerHtml, /Manage Preferences/);
    assert.match(bannerHtml, /href="\/privacy-policy"/);
  });

  it('2. keeps Meta Pixel disabled across page reload when consent was rejected or policy version mismatched', async () => {
    const adapter = createMemoryPersistenceAdapter();
    createDomEnvironment();

    await privacyConsent.rejectAdvertisingConsent({ storage: adapter.storage });
    const persisted = adapter.getStored();
    assert.equal(persisted.decision, 'rejected');
    assert.equal(persisted.policyVersion, privacyConsent.PRIVACY_POLICY_VERSION);
    assert.ok(!Number.isNaN(Date.parse(persisted.updatedAt)));

    // Simulate full browser reload with fresh in-memory state + spy fbq
    metaPixel.resetMetaPixelStateForTesting();
    privacyConsent.resetAdvertisingConsentForTesting({ clearMemoryRecord: false });
    const fbqCallsOnReload = [];
    const { appendedScripts } = createDomEnvironment({
      initialFbq: (...args) => fbqCallsOnReload.push(args),
    });

    const reloadedSnapshot = await privacyConsent.hydrateAdvertisingConsent({
      storage: adapter.storage,
    });

    assert.equal(reloadedSnapshot.hasLoaded, true);
    assert.equal(reloadedSnapshot.decision, 'rejected');
    assert.equal(reloadedSnapshot.isAccepted, false);
    assert.equal(reloadedSnapshot.isRejected, true);
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);
    assert.equal(metaPixel.initializeMetaPixel(), false);
    assert.equal(metaPixel.trackMetaPageView({ path: '/' }), false);
    assert.equal(fbqCallsOnReload.length, 0);
    assert.equal(appendedScripts.length, 0);

    // Banner stays hidden after explicit rejection
    const bannerHtml = renderWithConsent('/', React.createElement(AdvertisingConsentManager));
    assert.equal(bannerHtml, '');

    // Outdated policy version must fail closed
    const staleAdapter = createMemoryPersistenceAdapter({
      decision: 'accepted',
      policyVersion: 'stale-version',
      updatedAt: new Date().toISOString(),
    });
    const staleSnapshot = await privacyConsent.hydrateAdvertisingConsent({
      storage: staleAdapter.storage,
    });
    assert.equal(staleSnapshot.isAccepted, false);
    assert.equal(staleSnapshot.decision, null);
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);
  });

  it('3. allows Meta Pixel initialization after explicit accepted consent and persists timestamp/version', async () => {
    const fbqCalls = [];
    const { appendedScripts } = createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    const adapter = createMemoryPersistenceAdapter();

    const acceptedSnapshot = await privacyConsent.acceptAdvertisingConsent({
      storage: adapter.storage,
    });

    assert.equal(acceptedSnapshot.decision, 'accepted');
    assert.equal(acceptedSnapshot.isAccepted, true);
    assert.equal(
      acceptedSnapshot.policyVersion,
      privacyConsent.PRIVACY_POLICY_VERSION
    );
    assert.ok(adapter.getStored().updatedAt);
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), true);
    assert.equal(metaPixel.initializeMetaPixel(), true);
    assert.equal(appendedScripts.length, 1);
    assert.deepEqual(fbqCalls, [
      ['set', 'autoConfig', false, '1544828377479579'],
      ['init', '1544828377479579'],
    ]);
  });

  it('4. does not treat existing customer enquiry consent as advertising consent', async () => {
    const fbqCalls = [];
    const gaEvents = [];
    const { appendedScripts } = createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });

    const outcome = await ApplyPageModule.submitAndTrackEnquiry({
      formData: {
        ...VALID_FORM_DATA,
        consent: true,
      },
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-ENQ1',
        message: 'Saved',
      }),
      trackGaSubmitFn: (opts) => gaEvents.push(opts),
      navigateFn: () => {},
    });

    assert.equal(outcome.submitted, true);
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);
    assert.equal(privacyConsent.getAdvertisingConsentSnapshot().decision, null);
    assert.equal(appendedScripts.length, 0);
    assert.equal(fbqCalls.length, 0);
    assert.equal(gaEvents.length, 1);
  });

  it('5, 6 & 7. stops PageView, Lead, and re-init and signals fbq consent revoke after script initialization', async () => {
    const { mockWindow, appendedScripts } = createDomEnvironment();
    const adapter = createMemoryPersistenceAdapter();

    await privacyConsent.acceptAdvertisingConsent({ storage: adapter.storage });

    // Initialize script and track a PageView + queue an extra call before withdrawal
    const lastGaRef = { current: '' };
    const lastMetaRef = { current: '' };
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
      trackGaPageViewFn: () => {},
    });

    assert.equal(appendedScripts.length, 1);
    assert.equal(typeof mockWindow.fbq, 'function');
    assert.ok(
      mockWindow.fbq.queue.some((entry) => entry[0] === 'track' && entry[1] === 'PageView')
    );

    // Simulate user withdrawing consent while script has already loaded
    const withdrawnSnapshot = await privacyConsent.withdrawAdvertisingConsent({
      storage: adapter.storage,
    });

    assert.equal(withdrawnSnapshot.decision, 'withdrawn');
    assert.equal(withdrawnSnapshot.isAccepted, false);
    assert.equal(withdrawnSnapshot.isWithdrawn, true);
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);
    assert.equal(metaPixel.isMetaPixelOptedOut(), true);
    assert.equal(mockWindow.__MUKTIVA_META_CONSENT_REVOKED__, true);
    assert.equal(mockWindow.__MUKTIVA_META_OPT_OUT__, true);

    // Meta opt-out signal is queued on already-loaded fbq without un-flushed track calls remaining
    const queueAfterWithdrawal = mockWindow.fbq.queue.map((entry) => Array.from(entry));
    assert.ok(
      queueAfterWithdrawal.some(
        ([cmd, action]) => cmd === 'consent' && action === 'revoke'
      )
    );
    assert.equal(
      queueAfterWithdrawal.some(([cmd]) => cmd === 'track'),
      false
    );

    const callCountAfterWithdrawal = mockWindow.fbq.queue.length;

    // 5. No future PageView events after withdrawal
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/apply',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
      trackGaPageViewFn: () => {},
    });
    assert.equal(metaPixel.trackMetaPageView({ path: '/privacy-policy' }), false);

    // 6. No future Lead events after withdrawal even with official referenceId
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-WDRW',
        message: 'Saved',
      }),
      trackGaSubmitFn: () => {},
      navigateFn: () => {},
    });
    assert.equal(metaPixel.trackMetaLead({ hasReferenceId: true }), false);

    // 7. Re-initialization without fresh consent remains blocked
    assert.equal(metaPixel.initializeMetaPixel(), false);
    assert.equal(mockWindow.fbq.queue.length, callCountAfterWithdrawal);
  });

  it('8, 9 & 10. enforces failed, confirmed single Lead (no PII), and duplicate submission rules', async () => {
    const fbqCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    const adapter = createMemoryPersistenceAdapter();
    await privacyConsent.acceptAdvertisingConsent({ storage: adapter.storage });

    // 8. Failed enquiry -> no Lead event
    await assert.rejects(
      () =>
        ApplyPageModule.submitAndTrackEnquiry({
          formData: VALID_FORM_DATA,
          submitEnquiryFn: async () => {
            throw new Error('500 Backend Down');
          },
          trackGaSubmitFn: () => {},
          navigateFn: () => {},
        }),
      /500 Backend Down/
    );
    assert.equal(
      fbqCalls.filter(([cmd, evt]) => cmd === 'track' && evt === 'Lead').length,
      0
    );

    // 9. Successful enquiry with official referenceId -> one Lead event without PII
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-OK01',
        message: 'Confirmed',
      }),
      trackGaSubmitFn: () => {},
      navigateFn: () => {},
    });

    const leadCalls = fbqCalls.filter(([cmd, evt]) => cmd === 'track' && evt === 'Lead');
    assert.deepEqual(leadCalls, [['track', 'Lead']]);
    const serialized = JSON.stringify(fbqCalls);
    for (const pii of [
      'Rohan',
      '9876543210',
      '65000',
      'Acme',
      '500000',
      '4000',
      'LF-20261202',
    ]) {
      assert.equal(serialized.includes(pii), false);
    }

    // 10. Rapid duplicate submission -> no duplicate Lead event
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-DUP2',
        message: 'Confirmed',
      }),
      trackGaSubmitFn: () => {},
      navigateFn: () => {},
    });
    assert.equal(
      fbqCalls.filter(([cmd, evt]) => cmd === 'track' && evt === 'Lead').length,
      1
    );
  });

  it('11 & 12. suppresses Meta events and consent banner on DSA and Super Admin routes', async () => {
    const fbqCalls = [];
    const gaCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    const adapter = createMemoryPersistenceAdapter();
    await privacyConsent.acceptAdvertisingConsent({ storage: adapter.storage });

    for (const portalRoute of [
      { pathname: '/dsa/login', role: null, isAuthenticated: false },
      { pathname: '/dsa/dashboard', role: 'dsa', isAuthenticated: true },
      { pathname: '/dsa/enquiries/website', role: 'dsa', isAuthenticated: true },
      { pathname: '/super-admin/login', role: null, isAuthenticated: false },
      { pathname: '/super-admin/dashboard', role: 'super_admin', isAuthenticated: true },
      { pathname: '/super-admin/audit-logs', role: 'super_admin', isAuthenticated: true },
    ]) {
      usePageTrackingModule.dispatchRoutePageTracking({
        pathname: portalRoute.pathname,
        search: '',
        role: portalRoute.role,
        isAuthenticated: portalRoute.isAuthenticated,
        isCheckingAuth: false,
        lastGaTrackedKeyRef: { current: '' },
        lastMetaTrackedKeyRef: { current: '' },
        trackGaPageViewFn: (payload) => gaCalls.push(payload),
      });

      const portalManagerHtml = renderWithConsent(
        portalRoute.pathname,
        React.createElement(AdvertisingConsentManager)
      );
      assert.equal(portalManagerHtml, '');
    }

    assert.equal(fbqCalls.length, 0);
    assert.equal(gaCalls.length, 6);
  });

  it('13. exposes Footer Privacy Preferences control, opens Preferences UI, and updates Privacy Policy disclosures', () => {
    createDomEnvironment();
    const footerHtml = renderWithConsent('/', React.createElement(Footer));
    assert.match(footerHtml, />Privacy Preferences</);

    privacyConsent.openAdvertisingPreferences();
    assert.equal(privacyConsent.getAdvertisingConsentSnapshot().isPreferencesOpen, true);

    const modalHtml = renderWithConsent(
      '/',
      React.createElement(AdvertisingConsentManager)
    );
    assert.match(modalHtml, /data-testid="advertising-preferences-modal"/);
    assert.match(modalHtml, /Essential Website Functionality/);
    assert.match(modalHtml, /Meta Pixel Advertising Cookies \(Optional\)/);
    assert.match(modalHtml, /role="switch"/);
    assert.match(modalHtml, /aria-checked="false"/);
    assert.match(modalHtml, /Reject Advertising Cookies/);
    assert.match(modalHtml, /Save Preferences/);

    const policyHtml = renderWithConsent(
      '/privacy-policy',
      React.createElement(PrivacyPolicyPage)
    );
    assert.match(policyHtml, /Advertising Technologies, Meta Pixel/);
    assert.match(policyHtml, /1544828377479579/);
    assert.match(policyHtml, /PageView/);
    assert.match(policyHtml, /Lead/);
    assert.match(policyHtml, /Manage Advertising Preferences/);
    assert.match(policyHtml, /https:\/\/www\.facebook\.com\/privacy\/policy\//);
    assert.match(policyHtml, /rel="noopener noreferrer"/);
  });

  it('14. keeps GA4 tracking unaffected across consent rejection, acceptance transitions, and CSP boundaries', async () => {
    const fbqCalls = [];
    const gaCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });

    const lastGaRef = { current: '' };
    const lastMetaRef = { current: '' };
    const adapter = createMemoryPersistenceAdapter(null);

    await privacyConsent.hydrateAdvertisingConsent({ storage: adapter.storage });

    // Visit `/` before consent -> GA4 tracks once, Meta does not
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
      trackGaPageViewFn: (payload) => gaCalls.push(payload),
    });

    assert.equal(gaCalls.length, 1);
    assert.equal(fbqCalls.length, 0);

    // User subsequently accepts while still on `/` -> Meta fires PageView once WITHOUT duplicating GA4!
    await privacyConsent.acceptAdvertisingConsent({ storage: adapter.storage });
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
      trackGaPageViewFn: (payload) => gaCalls.push(payload),
    });

    assert.equal(gaCalls.length, 1);
    assert.equal(
      fbqCalls.filter(([cmd, evt]) => cmd === 'track' && evt === 'PageView').length,
      1
    );

    // Verify enforcing CSP in vercel.json stays strict and limits Meta origins without wildcards
    const vercelJson = JSON.parse(
      fs.readFileSync(path.join(CLIENT_ROOT, 'vercel.json'), 'utf8')
    );
    const cspReportOnly = vercelJson.headers?.[0]?.headers?.find(
      (h) => h.key === 'Content-Security-Policy-Report-Only'
    );
    const cspEnforced = vercelJson.headers?.[0]?.headers?.find(
      (h) => h.key === 'Content-Security-Policy'
    );
    assert.ok(cspEnforced);
    assert.ok(cspReportOnly);
    assert.ok(!cspEnforced.value.includes('unsafe-eval'));
    assert.ok(!/(^|\s)\*(\s|;|$)/.test(cspEnforced.value));
    assert.ok(!cspEnforced.value.includes('*.facebook.'));
    assert.ok(cspEnforced.value.includes("object-src 'none'"));
    assert.ok(cspEnforced.value.includes("frame-ancestors 'none'"));
    assert.ok(cspReportOnly.value.includes("require-trusted-types-for 'script'"));
  });
});
