import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');

let viteServer;
let metaPixel;
let analytics;
let usePageTrackingModule;
let ApplyPageModule;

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

  return { mockWindow, mockDocument, appendedScripts, dataLayer };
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
  analytics = await viteServer.ssrLoadModule('/src/services/analytics.js');
  usePageTrackingModule = await viteServer.ssrLoadModule(
    '/src/hooks/usePageTracking.js'
  );
  ApplyPageModule = await viteServer.ssrLoadModule('/src/pages/customer/ApplyPage.jsx');
});

beforeEach(() => {
  metaPixel.resetMetaPixelStateForTesting();
});

afterEach(() => {
  metaPixel.resetMetaPixelStateForTesting();
  delete globalThis.window;
  delete globalThis.document;
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('Meta Pixel integration & privacy safeguards', () => {
  it('1. initializes Meta Pixel externally without inline scripts and fails safely when blocked', () => {
    const indexHtml = fs.readFileSync(path.join(CLIENT_ROOT, 'index.html'), 'utf8');
    const bootstrapJs = fs.readFileSync(
      path.join(CLIENT_ROOT, 'public', 'meta-pixel-init.js'),
      'utf8'
    );

    assert.ok(indexHtml.includes('src="/meta-pixel-init.js"'));
    assert.ok(bootstrapJs.includes('1544828377479579'));
    assert.ok(!bootstrapJs.includes("fbq('track'"));
    assert.ok(!bootstrapJs.includes('fbq("track"'));

    const { mockWindow, appendedScripts } = createDomEnvironment();
    metaPixel.setMetaAdvertisingConsent(true);

    const initialized = metaPixel.initializeMetaPixel();
    assert.equal(initialized, true);
    assert.equal(appendedScripts.length, 1);
    assert.equal(
      appendedScripts[0].src,
      'https://connect.facebook.net/en_US/fbevents.js'
    );
    assert.equal(appendedScripts[0].async, true);
    assert.equal(typeof mockWindow.fbq, 'function');
    assert.equal(mockWindow.fbq.disablePushState, true);
    assert.equal(mockWindow.__MUKTIVA_META_INITIALIZED_ID__, '1544828377479579');

    const queuedCalls = mockWindow.fbq.queue.map((args) => Array.from(args));
    assert.deepEqual(queuedCalls, [
      ['set', 'autoConfig', false, '1544828377479579'],
      ['init', '1544828377479579'],
    ]);

    // Blocked DOM / throwing fbq must never crash application execution
    delete globalThis.document;
    assert.equal(metaPixel.initializeMetaPixel(), false);

    createDomEnvironment({
      initialFbq: () => {
        throw new Error('Blocked by privacy extension');
      },
    });
    metaPixel.setMetaAdvertisingConsent(true);
    assert.equal(metaPixel.initializeMetaPixel(), false);
    assert.equal(metaPixel.trackMetaPageView({ path: '/' }), false);
    assert.equal(metaPixel.trackMetaLead({ hasReferenceId: true }), false);
  });

  it('2. prevents duplicate initialization and duplicate initial PageView calls', () => {
    const fbqCalls = [];
    const { appendedScripts } = createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    metaPixel.setMetaAdvertisingConsent(true);

    assert.equal(metaPixel.initializeMetaPixel(), true);
    assert.equal(metaPixel.initializeMetaPixel(), true);
    assert.equal(appendedScripts.length, 1);
    assert.deepEqual(fbqCalls, [
      ['set', 'autoConfig', false, '1544828377479579'],
      ['init', '1544828377479579'],
    ]);
  });

  it('3. tracks PageView once per public customer route, strips unsafe queries, and deduplicates rapid repeats', () => {
    const fbqCalls = [];
    const gaCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    metaPixel.setMetaAdvertisingConsent(true);

    const lastTrackedKeyRef = { current: '' };

    // Initial visit to `/`
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastTrackedKeyRef,
      trackGaPageViewFn: (payload) => gaCalls.push(payload),
    });

    // StrictMode / auth settling repeat on `/` should not emit a duplicate PageView
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastTrackedKeyRef,
      trackGaPageViewFn: (payload) => gaCalls.push(payload),
    });

    // Public route with sensitive query parameters must strip query strings
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/apply',
      search: '?mobile=9876543210&email=user@example.com&token=secret',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastTrackedKeyRef,
      trackGaPageViewFn: (payload) => gaCalls.push(payload),
    });

    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/application-success',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastTrackedKeyRef,
      trackGaPageViewFn: (payload) => gaCalls.push(payload),
    });

    const pageViewCalls = fbqCalls.filter(
      ([cmd, evt]) => cmd === 'track' && evt === 'PageView'
    );
    assert.equal(pageViewCalls.length, 3);
    assert.equal(gaCalls.length, 3);
    assert.equal(gaCalls[1].path, '/apply');

    // Direct duplicate PageView within dedupe window is also ignored
    assert.equal(metaPixel.trackMetaPageView({ path: '/apply' }), true);
    assert.equal(metaPixel.trackMetaPageView({ path: '/apply' }), false);
  });

  it('4. blocks Meta PageView and initialization across DSA, Super Admin, auth token, and unknown routes while preserving GA4', () => {
    const fbqCalls = [];
    const gaCalls = [];
    const { appendedScripts } = createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    metaPixel.setMetaAdvertisingConsent(true);

    const protectedOrExcludedRoutes = [
      { pathname: '/dsa/login', isAuthenticated: false, role: null },
      { pathname: '/dsa/signup', isAuthenticated: false, role: null },
      { pathname: '/dsa/forgot-password', isAuthenticated: false, role: null },
      { pathname: '/dsa/reset-password/secretResetToken123', isAuthenticated: false, role: null },
      { pathname: '/dsa/dashboard', isAuthenticated: true, role: 'dsa' },
      { pathname: '/dsa/enquiries/website', isAuthenticated: true, role: 'dsa' },
      { pathname: '/dsa/enquiries/507f1f77bcf86cd799439021', isAuthenticated: true, role: 'dsa' },
      { pathname: '/super-admin/login', isAuthenticated: false, role: null },
      { pathname: '/super-admin/dashboard', isAuthenticated: true, role: 'super_admin' },
      { pathname: '/super-admin/audit-logs', isAuthenticated: true, role: 'super_admin' },
      { pathname: '/super-admin/login-history', isAuthenticated: true, role: 'super_admin' },
      { pathname: '/unknown-secret-path', isAuthenticated: false, role: null },
    ];

    for (const route of protectedOrExcludedRoutes) {
      const lastTrackedKeyRef = { current: '' };
      usePageTrackingModule.dispatchRoutePageTracking({
        pathname: route.pathname,
        search: '?search=Rohan+9876543210',
        role: route.role,
        isAuthenticated: route.isAuthenticated,
        isCheckingAuth: false,
        lastTrackedKeyRef,
        trackGaPageViewFn: (payload) => gaCalls.push(payload),
      });

      assert.equal(
        metaPixel.trackMetaPageView({ path: route.pathname, pageCategory: 'customer' }),
        false
      );
    }

    assert.equal(fbqCalls.length, 0);
    assert.equal(appendedScripts.length, 0);
    assert.equal(gaCalls.length, protectedOrExcludedRoutes.length);
  });

  it('5. fires Meta Lead event only once after confirmed backend submission with official referenceId', async () => {
    const fbqCalls = [];
    const gaEvents = [];
    const navCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    metaPixel.setMetaAdvertisingConsent(true);

    const result = await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-ABCD',
        message: 'Saved successfully',
      }),
      trackGaSubmitFn: (opts) => gaEvents.push(opts),
      navigateFn: (to, options) => navCalls.push({ to, options }),
    });

    assert.equal(result.submitted, true);
    assert.equal(result.referenceId, 'LF-20261202-ABCD');
    assert.equal(gaEvents.length, 1);
    assert.equal(navCalls.length, 1);
    assert.equal(navCalls[0].to, '/application-success');
    assert.equal(navCalls[0].options.state.referenceId, 'LF-20261202-ABCD');

    const leadCalls = fbqCalls.filter(
      ([cmd, evt]) => cmd === 'track' && evt === 'Lead'
    );
    assert.equal(leadCalls.length, 1);

    // Rapid duplicate submission triggers must not emit a duplicate Lead event
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-WXYZ',
        message: 'Saved again',
      }),
      trackGaSubmitFn: () => {},
      navigateFn: () => {},
    });

    const afterDuplicateLeadCalls = fbqCalls.filter(
      ([cmd, evt]) => cmd === 'track' && evt === 'Lead'
    );
    assert.equal(afterDuplicateLeadCalls.length, 1);
  });

  it('6. does not fire Lead event on failed backend submissions or form validation errors', async () => {
    const fbqCalls = [];
    const gaEvents = [];
    const navCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    metaPixel.setMetaAdvertisingConsent(true);

    await assert.rejects(
      () =>
        ApplyPageModule.submitAndTrackEnquiry({
          formData: VALID_FORM_DATA,
          submitEnquiryFn: async () => {
            throw new Error('Server unreachable');
          },
          trackGaSubmitFn: (opts) => gaEvents.push(opts),
          navigateFn: (to, options) => navCalls.push({ to, options }),
        }),
      /Server unreachable/
    );

    const validationOutcome = await ApplyPageModule.submitAndTrackEnquiry({
      formData: {
        ...VALID_FORM_DATA,
        mobile: '123',
        consent: false,
      },
      submitEnquiryFn: async () => ({
        referenceId: 'LF-SHOULD-NOT-RUN',
      }),
      trackGaSubmitFn: (opts) => gaEvents.push(opts),
      navigateFn: (to, options) => navCalls.push({ to, options }),
    });

    assert.equal(validationOutcome.submitted, false);
    assert.equal(fbqCalls.length, 0);
    assert.equal(gaEvents.length, 0);
    assert.equal(navCalls.length, 0);
  });

  it('7. does not fire Lead event when backend omits or blanks out referenceId', async () => {
    const fbqCalls = [];
    const gaEvents = [];
    const navCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    metaPixel.setMetaAdvertisingConsent(true);

    for (const badResponse of [
      { message: 'ok' },
      { referenceId: '' },
      { referenceId: '   ' },
      { referenceId: null },
    ]) {
      await assert.rejects(
        () =>
          ApplyPageModule.submitAndTrackEnquiry({
            formData: VALID_FORM_DATA,
            submitEnquiryFn: async () => badResponse,
            trackGaSubmitFn: (opts) => gaEvents.push(opts),
            navigateFn: (to, options) => navCalls.push({ to, options }),
          }),
        /no official enquiry reference ID/
      );
    }

    assert.equal(metaPixel.trackMetaLead({ hasReferenceId: false }), false);
    assert.equal(metaPixel.trackMetaLead(), false);
    assert.equal(fbqCalls.length, 0);
    assert.equal(gaEvents.length, 0);
    assert.equal(navCalls.length, 0);
  });

  it('8. never transmits customer PII or reference IDs in Meta Pixel event arguments', async () => {
    const fbqCalls = [];
    createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });
    metaPixel.setMetaAdvertisingConsent(true);

    metaPixel.trackMetaPageView({
      path: '/apply',
      search: '?name=Rohan&mobile=9876543210&amount=500000',
      pageCategory: 'customer',
    });

    metaPixel.trackMetaLead({
      hasReferenceId: true,
      name: VALID_FORM_DATA.name,
      mobile: VALID_FORM_DATA.mobile,
      income: VALID_FORM_DATA.income,
      company: VALID_FORM_DATA.company,
      amount: VALID_FORM_DATA.amount,
      emi: VALID_FORM_DATA.emi,
      referenceId: 'LF-20261202-SECRET',
    });

    const trackCalls = fbqCalls.filter(([cmd]) => cmd === 'track');
    assert.deepEqual(trackCalls, [
      ['track', 'PageView'],
      ['track', 'Lead'],
    ]);

    const serialized = JSON.stringify(fbqCalls);
    for (const piiMarker of [
      'Rohan',
      '9876543210',
      'Bengaluru',
      '65000',
      'Acme',
      '500000',
      '4000',
      'LF-20261202',
    ]) {
      assert.equal(
        serialized.includes(piiMarker),
        false,
        `Unexpected customer value leaked into fbq calls: ${piiMarker}`
      );
    }
  });

  it('9. keeps Meta Pixel completely disabled by default when separate advertising consent is missing', async () => {
    const fbqCalls = [];
    const gaEvents = [];
    const { appendedScripts, dataLayer } = createDomEnvironment({
      initialFbq: (...args) => fbqCalls.push(args),
    });

    // Advertising consent defaults to disabled (enquiry contact consent alone is NOT advertising consent)
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);
    assert.equal(metaPixel.initializeMetaPixel(), false);

    const lastTrackedKeyRef = { current: '' };
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/apply',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastTrackedKeyRef,
    });

    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA, // formData.consent === true for enquiry handling
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-CONSENT',
        message: 'Saved successfully',
      }),
      trackGaSubmitFn: (opts) => gaEvents.push(opts),
      navigateFn: () => {},
    });

    assert.equal(appendedScripts.length, 0);
    assert.equal(fbqCalls.length, 0);

    // Existing GA4 tracking continues unaffected
    assert.ok(
      dataLayer.some(
        ([cmd, eventName]) => cmd === 'event' && eventName === 'page_view'
      )
    );
    assert.equal(gaEvents.length, 1);

    // Analytics module functions continue working independently
    assert.equal(
      analytics.sanitizeAnalyticsPath('/apply', '?source=website'),
      '/apply?source=website'
    );
  });
});
