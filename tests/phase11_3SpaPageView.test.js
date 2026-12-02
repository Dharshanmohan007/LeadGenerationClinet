import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');

let viteServer;
let metaPixel;
let privacyConsent;
let analytics;
let usePageTrackingModule;
let ApplyPageModule;

const VALID_FORM_DATA = {
  name: 'Kavya Nair',
  mobile: '9876543210',
  city: 'Pune',
  employment: 'Salaried',
  income: '75000',
  company: 'FinServe Tech',
  experience: '2–5 years',
  amount: '500000',
  emi: '5000',
  purpose: 'Personal expenses',
  consent: true,
};

/**
 * Simulates Meta's fbevents.js runtime semantics:
 * - Suppresses subsequent `PageView` beacons in the same document unless `fbq.allowDuplicatePageViews === true`.
 * - Tracks `consent` (`grant` / `revoke`) and records transmitted vs suppressed calls.
 */
function createSpaSdkEnvironment() {
  const appendedScripts = [];
  const dataLayer = [];
  const sdkAllCalls = [];
  const sdkTransmittedEvents = [];
  let pageViewCountInDoc = 0;
  let consentGrantedInSdk = true;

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
        onload: null,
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

  globalThis.window = mockWindow;
  globalThis.document = mockDocument;

  function processSdkCall(args) {
    const fbq = mockWindow.fbq;
    const normalized = Array.from(args);
    sdkAllCalls.push(normalized);

    const [cmd, name] = normalized;
    if (cmd === 'consent') {
      consentGrantedInSdk = name === 'grant';
      return;
    }

    if (cmd === 'track') {
      if (!consentGrantedInSdk) {
        return;
      }
      if (name === 'PageView') {
        if (pageViewCountInDoc >= 1 && fbq?.allowDuplicatePageViews !== true) {
          // Mirrors Meta fbevents.js suppression when disablePushState = true without allowDuplicatePageViews = true
          return;
        }
        pageViewCountInDoc += 1;
      }
      sdkTransmittedEvents.push(normalized);
    }
  }

  function simulateSdkLoad() {
    const scriptNode = appendedScripts.find((script) =>
      String(script.src).includes('connect.facebook.net/en_US/fbevents.js')
    );
    assert.ok(scriptNode, 'Expected external fbevents.js script tag');

    const fbq = mockWindow.fbq;
    assert.equal(typeof fbq, 'function');
    assert.equal(fbq.disablePushState, true);
    assert.equal(fbq.allowDuplicatePageViews, true);

    if (Array.isArray(fbq.queue)) {
      const pending = fbq.queue.splice(0, fbq.queue.length);
      for (const queuedArgs of pending) {
        processSdkCall(queuedArgs);
      }
    }
    fbq.callMethod = function callMethod(...args) {
      processSdkCall(args);
    };
    scriptNode.onload?.();
  }

  return {
    mockWindow,
    appendedScripts,
    dataLayer,
    sdkAllCalls,
    sdkTransmittedEvents,
    simulateSdkLoad,
  };
}

function trackRoute(pathname, search, refs) {
  return usePageTrackingModule.dispatchRoutePageTracking({
    pathname,
    search,
    role: null,
    isAuthenticated: false,
    isCheckingAuth: false,
    lastGaTrackedKeyRef: refs.lastGaRef,
    lastMetaTrackedKeyRef: refs.lastMetaRef,
  });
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
  analytics = await viteServer.ssrLoadModule('/src/services/analytics.js');
  usePageTrackingModule = await viteServer.ssrLoadModule(
    '/src/hooks/usePageTracking.js'
  );
  ApplyPageModule = await viteServer.ssrLoadModule('/src/pages/customer/ApplyPage.jsx');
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

describe('Phase 11.3: Meta Pixel SPA PageView Remediation & Regression Suite', () => {
  it('enforces default disabled, rejection isolation, GA4 independence, SPA multi-route PageViews, dedupe, withdrawal/re-acceptance, and Lead gating', async () => {
    const {
      mockWindow,
      appendedScripts,
      dataLayer,
      sdkAllCalls,
      sdkTransmittedEvents,
      simulateSdkLoad,
    } = createSpaSdkEnvironment();

    const refs = {
      lastGaRef: { current: '' },
      lastMetaRef: { current: '' },
    };

    // 10. No tracking before consent + 14. GA4 remains independent
    analytics.initializeAnalytics();
    trackRoute('/', '', refs);
    assert.equal(mockWindow.fbq, undefined);
    assert.equal(appendedScripts.length, 0);
    assert.equal(sdkTransmittedEvents.length, 0);
    assert.equal(
      dataLayer.filter(([cmd, evt]) => cmd === 'event' && evt === 'page_view').length,
      1
    );

    // 9. No tracking when advertising consent is rejected + GA4 continues tracking
    await privacyConsent.rejectAdvertisingConsent();
    trackRoute('/apply', '', refs);
    assert.equal(mockWindow.fbq, undefined);
    assert.equal(appendedScripts.length, 0);
    assert.equal(
      dataLayer.filter(([cmd, evt]) => cmd === 'event' && evt === 'page_view').length,
      2
    );

    // 1. Initial PageView after acceptance with disablePushState=true and allowDuplicatePageViews=true
    await privacyConsent.acceptAdvertisingConsent();
    trackRoute('/', '', refs);
    assert.equal(appendedScripts.length, 1);
    assert.equal(mockWindow.fbq.disablePushState, true);
    assert.equal(mockWindow.fbq.allowDuplicatePageViews, true);

    simulateSdkLoad();
    assert.deepEqual(sdkTransmittedEvents, [['track', 'PageView']]);
    assert.equal(mockWindow.fbq.disablePushState, true);
    assert.equal(mockWindow.fbq.allowDuplicatePageViews, true);

    // 2. Second PageView on React Router SPA navigation (/apply) + 13. no duplicate for same route query update
    trackRoute('/apply', '?step=1&mobile=9876543210', refs);
    trackRoute('/apply', '?step=2&mobile=9876543210', refs);
    assert.equal(sdkTransmittedEvents.length, 2);

    // 3. Third PageView on subsequent SPA navigation (/privacy-policy)
    trackRoute('/privacy-policy', '', refs);
    assert.equal(sdkTransmittedEvents.length, 3);
    assert.deepEqual(sdkTransmittedEvents, [
      ['track', 'PageView'],
      ['track', 'PageView'],
      ['track', 'PageView'],
    ]);

    // 11 & 12. Re-invoking initializeMetaPixel creates zero duplicate scripts or init calls
    assert.equal(metaPixel.initializeMetaPixel(), true);
    assert.equal(appendedScripts.length, 1);
    assert.equal(
      sdkAllCalls.filter(([cmd]) => cmd === 'init').length,
      1
    );

    // 4. Withdrawal after SDK initialization signals revoke and blocks subsequent PageView/Lead
    await privacyConsent.withdrawAdvertisingConsent();
    assert.deepEqual(sdkAllCalls[sdkAllCalls.length - 1], ['consent', 'revoke']);
    assert.equal(mockWindow.fbq.disablePushState, true);
    assert.equal(mockWindow.fbq.allowDuplicatePageViews, true);

    trackRoute('/terms-and-conditions', '', refs);
    assert.equal(sdkTransmittedEvents.length, 3);

    // 8. No Lead event when backend fails or omits referenceId (even after subsequent acceptance, failed submit still blocked)
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-BLOCKED-WHILE-WITHDRAWN',
        message: 'Saved',
      }),
      navigateFn: () => {},
    });
    assert.equal(sdkTransmittedEvents.length, 3);

    // 5 & 6. Fresh consent after withdrawal resumes PageView without duplicate script/init and preserves SPA flags
    await privacyConsent.acceptAdvertisingConsent();
    assert.equal(mockWindow.fbq.disablePushState, true);
    assert.equal(mockWindow.fbq.allowDuplicatePageViews, true);

    trackRoute('/terms-and-conditions', '', refs);
    trackRoute('/apply', '', refs);
    assert.equal(appendedScripts.length, 1);
    assert.equal(
      sdkAllCalls.filter(([cmd]) => cmd === 'init').length,
      1
    );
    assert.equal(
      sdkAllCalls.filter(([cmd, arg]) => cmd === 'consent' && arg === 'grant').length,
      1
    );
    assert.equal(
      sdkTransmittedEvents.filter(([, evt]) => evt === 'PageView').length,
      5
    );

    // 8 (continued). Failed backend submission does NOT emit Lead even with active consent
    await assert.rejects(
      () =>
        ApplyPageModule.submitAndTrackEnquiry({
          formData: VALID_FORM_DATA,
          submitEnquiryFn: async () => {
            throw new Error('Server 500');
          },
          navigateFn: () => {},
        }),
      /Server 500/
    );
    assert.equal(
      sdkTransmittedEvents.filter(([, evt]) => evt === 'Lead').length,
      0
    );

    // 7. Lead event emits cleanly once after confirmed backend success (no PII arguments)
    let navigatedTarget = null;
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-P113OK',
        message: 'Confirmed',
      }),
      navigateFn: (to) => {
        navigatedTarget = to;
      },
    });
    assert.equal(navigatedTarget, '/application-success');
    assert.equal(
      sdkTransmittedEvents.filter(([, evt]) => evt === 'Lead').length,
      1
    );
    assert.deepEqual(sdkTransmittedEvents[sdkTransmittedEvents.length - 1], [
      'track',
      'Lead',
    ]);

    // 14. Confirm GA4 remained completely independent across every consent state
    const gaPageViews = dataLayer.filter(
      ([cmd, evt]) => cmd === 'event' && evt === 'page_view'
    );
    const gaLeadSubmits = dataLayer.filter(
      ([cmd, evt]) => cmd === 'event' && evt === 'enquiry_form_submit'
    );
    // /, /apply, /, /apply, /privacy-policy, /terms-and-conditions, /apply = 7 distinct GA transitions
    // (same-route query update on /apply and repeat /terms-and-conditions on re-accept stay deduplicated)
    assert.equal(gaPageViews.length, 7);
    assert.equal(gaLeadSubmits.length, 2);
  });
});
