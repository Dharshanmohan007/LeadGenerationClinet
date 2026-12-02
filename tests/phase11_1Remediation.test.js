import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');

let viteServer;
let metaPixel;
let privacyConsent;
let analytics;
let usePageTrackingModule;
let ApplyPageModule;
let AdvertisingConsentManager;
let getModalFocusableElements;
let handlePreferencesModalKeyDown;
let syncPreferencesDialogFocus;
let Footer;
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

function createAsyncSdkEnvironment() {
  const appendedScripts = [];
  const dataLayer = [];
  const sdkExecutedCalls = [];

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

  function simulateLateSdkLoad() {
    const scriptNode = appendedScripts.find((script) =>
      String(script.src).includes('connect.facebook.net/en_US/fbevents.js')
    );
    assert.ok(scriptNode, 'Expected fbevents.js script element to exist before load');

    const fbq = mockWindow.fbq;
    assert.equal(typeof fbq, 'function');

    // Mirror fbevents.js draining queued commands, attaching callMethod, and firing onload
    if (Array.isArray(fbq.queue)) {
      const pending = fbq.queue.splice(0, fbq.queue.length);
      for (const queuedArgs of pending) {
        sdkExecutedCalls.push(Array.from(queuedArgs));
      }
    }
    fbq.callMethod = function callMethod(...args) {
      sdkExecutedCalls.push(args);
    };
    scriptNode.onload?.();
  }

  return {
    mockWindow,
    appendedScripts,
    dataLayer,
    sdkExecutedCalls,
    simulateLateSdkLoad,
  };
}

function createFocusHarness() {
  const doc = {
    body: { id: 'body' },
    activeElement: null,
    contains(el) {
      return Boolean(el?.isConnected);
    },
  };
  doc.activeElement = doc.body;

  function makeElement(id, { disabled = false, isConnected = true } = {}) {
    return {
      id,
      disabled,
      isConnected,
      focusCalls: 0,
      attributes: new Map(disabled ? [['disabled', '']] : []),
      getAttribute(name) {
        return this.attributes.get(name) ?? null;
      },
      hasAttribute(name) {
        return this.attributes.has(name);
      },
      focus() {
        this.focusCalls += 1;
        doc.activeElement = this;
      },
    };
  }

  return { doc, makeElement };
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
  analytics = await viteServer.ssrLoadModule('/src/services/analytics.js');
  usePageTrackingModule = await viteServer.ssrLoadModule(
    '/src/hooks/usePageTracking.js'
  );
  ApplyPageModule = await viteServer.ssrLoadModule('/src/pages/customer/ApplyPage.jsx');
  const managerMod = await viteServer.ssrLoadModule(
    '/src/components/common/AdvertisingConsentManager.jsx'
  );
  AdvertisingConsentManager = managerMod.default;
  getModalFocusableElements = managerMod.getModalFocusableElements;
  handlePreferencesModalKeyDown = managerMod.handlePreferencesModalKeyDown;
  syncPreferencesDialogFocus = managerMod.syncPreferencesDialogFocus;
  ({ default: Footer } = await viteServer.ssrLoadModule(
    '/src/components/common/Footer.jsx'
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

describe('Phase 11.1 Remediation 1 — Meta Pixel Withdrawal Queue Race Condition', () => {
  it('1-6. cancels queued init/PageView/Lead before late SDK load, keeps Meta revoked, and preserves GA4', async () => {
    const {
      mockWindow,
      appendedScripts,
      dataLayer,
      sdkExecutedCalls,
      simulateLateSdkLoad,
    } = createAsyncSdkEnvironment();

    const lastGaRef = { current: '' };
    const lastMetaRef = { current: '' };

    // 1. Accept consent and trigger async fbevents.js append + queued init + queued PageView
    await privacyConsent.acceptAdvertisingConsent();
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
    });

    assert.equal(appendedScripts.length, 1);
    assert.equal(mockWindow.fbq.callMethod, undefined);
    assert.ok(
      mockWindow.fbq.queue.some((args) => args[0] === 'init'),
      'Pre-withdrawal queue contains pending init before SDK finishes loading'
    );

    // Withdraw immediately BEFORE fbevents.js finishes downloading
    await privacyConsent.withdrawAdvertisingConsent();

    // Queue must have cancelled init/set/track and contain only consent revoke
    assert.deepEqual(
      mockWindow.fbq.queue.map((args) => Array.from(args)),
      [['consent', 'revoke']]
    );
    assert.equal(mockWindow.__MUKTIVA_META_INITIALIZED_ID__, undefined);
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);
    assert.equal(metaPixel.isMetaPixelOptedOut(), true);

    // Simulate navigating and submitting BEFORE SDK finishes loading -> must not enqueue PageView or Lead
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/apply',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
    });
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-RACE1',
        message: 'Confirmed',
      }),
      navigateFn: () => {},
    });

    assert.deepEqual(
      mockWindow.fbq.queue.map((args) => Array.from(args)),
      [['consent', 'revoke']]
    );

    // 4 & 5. Late SDK script load finishes after withdrawal -> init, PageView, Lead NEVER execute
    simulateLateSdkLoad();

    assert.equal(
      sdkExecutedCalls.some(([cmd]) => cmd === 'init' || cmd === 'set' || cmd === 'track'),
      false,
      `Unexpected init/set/track executed on late SDK load: ${JSON.stringify(sdkExecutedCalls)}`
    );
    assert.ok(
      sdkExecutedCalls.some(([cmd, arg]) => cmd === 'consent' && arg === 'revoke')
    );
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), false);

    // 6. Post-late-load reinitialization, PageView, Lead, and direct shim calls remain blocked
    assert.equal(metaPixel.initializeMetaPixel(), false);
    assert.equal(metaPixel.trackMetaPageView({ path: '/privacy-policy' }), false);
    assert.equal(metaPixel.trackMetaLead({ hasReferenceId: true }), false);
    mockWindow.fbq('track', 'PageView');
    assert.equal(
      sdkExecutedCalls.some(([cmd]) => cmd === 'init' || cmd === 'track'),
      false
    );

    // 10. GA4 continued dispatching page_view & enquiry_form_submit throughout
    const gaEvents = dataLayer
      .filter(([cmd]) => cmd === 'event')
      .map(([, name]) => name);
    assert.ok(gaEvents.includes('page_view'));
    assert.ok(gaEvents.includes('enquiry_form_submit'));
  });

  it('7-10. safely reinitializes once on fresh consent after late SDK load, prevents duplicate init, and blocks again on Case B withdrawal', async () => {
    const {
      mockWindow,
      appendedScripts,
      dataLayer,
      sdkExecutedCalls,
      simulateLateSdkLoad,
    } = createAsyncSdkEnvironment();

    const lastGaRef = { current: '' };
    const lastMetaRef = { current: '' };

    // Accept -> withdraw pre-load -> late SDK load finishes while revoked
    await privacyConsent.acceptAdvertisingConsent();
    metaPixel.initializeMetaPixel();
    await privacyConsent.withdrawAdvertisingConsent();
    simulateLateSdkLoad();
    sdkExecutedCalls.length = 0;

    // 7. Re-accept fresh consent after late SDK load
    await privacyConsent.acceptAdvertisingConsent();
    assert.equal(metaPixel.hasMetaAdvertisingConsent(), true);
    assert.equal(metaPixel.isMetaPixelOptedOut(), false);

    // Dispatch public route -> grants consent & runs deferred single init + single PageView without adding duplicate <script>
    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/privacy-policy',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
    });

    assert.equal(appendedScripts.length, 1);
    assert.deepEqual(sdkExecutedCalls, [
      ['consent', 'grant'],
      ['set', 'autoConfig', false, '1544828377479579'],
      ['init', '1544828377479579'],
      ['track', 'PageView'],
    ]);

    // 8. Duplicate initialization is prevented
    assert.equal(metaPixel.initializeMetaPixel(), true);
    assert.equal(appendedScripts.length, 1);
    assert.equal(
      sdkExecutedCalls.filter(([cmd]) => cmd === 'init').length,
      1
    );

    // 9. Case B withdrawal AFTER SDK has already loaded blocks future PageView & Lead
    sdkExecutedCalls.length = 0;
    await privacyConsent.withdrawAdvertisingConsent();
    assert.deepEqual(sdkExecutedCalls, [['consent', 'revoke']]);
    assert.equal(typeof mockWindow.fbq.callMethod, 'function');

    usePageTrackingModule.dispatchRoutePageTracking({
      pathname: '/terms-and-conditions',
      search: '',
      role: null,
      isAuthenticated: false,
      isCheckingAuth: false,
      lastGaTrackedKeyRef: lastGaRef,
      lastMetaTrackedKeyRef: lastMetaRef,
    });
    await ApplyPageModule.submitAndTrackEnquiry({
      formData: VALID_FORM_DATA,
      submitEnquiryFn: async () => ({
        referenceId: 'LF-20261202-CASEB',
        message: 'Saved',
      }),
      navigateFn: () => {},
    });

    assert.equal(metaPixel.initializeMetaPixel(), false);
    assert.deepEqual(sdkExecutedCalls, [['consent', 'revoke']]);

    // 10. GA4 tracked /apply -> /terms-and-conditions + submit cleanly despite Meta revocation
    const gaEvents = dataLayer
      .filter(([cmd]) => cmd === 'event')
      .map(([, name]) => name);
    assert.equal(gaEvents.filter((n) => n === 'page_view').length, 2);
    assert.ok(gaEvents.includes('enquiry_form_submit'));
  });
});

describe('Phase 11.1 Remediation 2 — Advertising Preferences Dialog Accessibility', () => {
  it('1-4. moves focus into dialog on open, traps Tab/Shift+Tab, closes on Escape, and restores focus to opener', () => {
    const { doc, makeElement } = createFocusHarness();

    const footerOpener = makeElement('footer-privacy-preferences-btn');
    const outsideButton = makeElement('outside-page-link');
    const closeBtn = makeElement('modal-close-btn');
    const switchBtn = makeElement('modal-switch-btn');
    const policyLink = makeElement('modal-policy-link');
    const rejectBtn = makeElement('modal-reject-btn');
    const saveBtn = makeElement('modal-save-btn');
    const focusableOrder = [closeBtn, switchBtn, policyLink, rejectBtn, saveBtn];

    const modalContainer = {
      id: 'advertising-preferences-modal',
      focus: () => {},
      querySelectorAll: () => focusableOrder,
      contains: (target) => focusableOrder.includes(target),
    };

    const previousFocusRef = { current: null };

    // 1. User focuses Footer "Privacy Preferences" button and opens dialog
    footerOpener.focus();
    assert.equal(doc.activeElement, footerOpener);

    const openResult = syncPreferencesDialogFocus({
      isOpen: true,
      wasOpen: false,
      previousFocusRef,
      modalContainer,
      initialFocusEl: closeBtn,
      doc,
    });
    assert.equal(openResult, 'opened');
    assert.equal(previousFocusRef.current, footerOpener);
    assert.equal(doc.activeElement, closeBtn);

    // 3. Keyboard Tab & Shift+Tab trap stays inside modal
    assert.deepEqual(
      getModalFocusableElements(modalContainer).map((el) => el.id),
      [
        'modal-close-btn',
        'modal-switch-btn',
        'modal-policy-link',
        'modal-reject-btn',
        'modal-save-btn',
      ]
    );

    // Shift+Tab on first focusable wraps to last
    let prevented = false;
    handlePreferencesModalKeyDown(
      { key: 'Tab', shiftKey: true, preventDefault: () => { prevented = true; } },
      { container: modalContainer, activeElement: doc.activeElement }
    );
    assert.equal(prevented, true);
    assert.equal(doc.activeElement, saveBtn);

    // Tab on last focusable wraps to first
    prevented = false;
    handlePreferencesModalKeyDown(
      { key: 'Tab', shiftKey: false, preventDefault: () => { prevented = true; } },
      { container: modalContainer, activeElement: doc.activeElement }
    );
    assert.equal(prevented, true);
    assert.equal(doc.activeElement, closeBtn);

    // Tab when active element somehow sits behind the modal pulls focus back inside
    outsideButton.focus();
    prevented = false;
    handlePreferencesModalKeyDown(
      { key: 'Tab', shiftKey: false, preventDefault: () => { prevented = true; } },
      { container: modalContainer, activeElement: doc.activeElement }
    );
    assert.equal(prevented, true);
    assert.equal(doc.activeElement, closeBtn);

    // 4. Escape closes dialog cleanly
    let closedViaEscape = false;
    let escapePrevented = false;
    handlePreferencesModalKeyDown(
      { key: 'Escape', preventDefault: () => { escapePrevented = true; } },
      {
        container: modalContainer,
        onClose: () => {
          closedViaEscape = true;
        },
      }
    );
    assert.equal(escapePrevented, true);
    assert.equal(closedViaEscape, true);

    // 2. Closing restores focus back to original opener button
    const closeResult = syncPreferencesDialogFocus({
      isOpen: false,
      wasOpen: true,
      previousFocusRef,
      modalContainer,
      initialFocusEl: closeBtn,
      doc,
    });
    assert.equal(closeResult, 'restored_trigger');
    assert.equal(doc.activeElement, footerOpener);

    // Fallback restoration to banner Manage Preferences button when banner re-mounts after unmounted trigger
    const detachedBannerBtn = makeElement('old-banner-btn', { isConnected: false });
    const remountedBannerBtn = makeElement('remounted-banner-btn', { isConnected: true });
    const fallbackRef = { current: detachedBannerBtn };
    const bannerFallbackResult = syncPreferencesDialogFocus({
      isOpen: false,
      wasOpen: true,
      previousFocusRef: fallbackRef,
      modalContainer,
      bannerFallbackEl: remountedBannerBtn,
      preferBannerFallback: true,
      doc,
    });
    assert.equal(bannerFallbackResult, 'restored_banner');
    assert.equal(doc.activeElement, remountedBannerBtn);
  });

  it('5-7. verifies accessible dialog role/name/close label, Accept/Reject/Withdraw controls, and Footer reopening', async () => {
    createAsyncSdkEnvironment();

    // Footer exposes Privacy Preferences button
    const footerHtml = renderWithConsent('/', React.createElement(Footer));
    assert.match(footerHtml, /<button[^>]*type="button"[^>]*>Privacy Preferences<\/button>/);

    // Banner exposes accessible Accept, Reject, and Manage Preferences actions when unset
    await privacyConsent.hydrateAdvertisingConsent({
      storage: { async read() { return null; }, async write() { return true; } },
    });
    const bannerHtml = renderWithConsent(
      '/',
      React.createElement(AdvertisingConsentManager)
    );
    assert.match(bannerHtml, /role="region"/);
    assert.match(bannerHtml, /aria-label="Advertising cookie preferences"/);
    assert.match(bannerHtml, />Accept Advertising Cookies</);
    assert.match(bannerHtml, />Reject Advertising Cookies</);
    assert.match(bannerHtml, />Manage Preferences</);

    // Footer triggers Preferences dialog opening with dialog role, aria-modal, labelledby, and close label
    privacyConsent.openAdvertisingPreferences();
    const modalUnsetHtml = renderWithConsent(
      '/',
      React.createElement(AdvertisingConsentManager)
    );
    assert.match(modalUnsetHtml, /role="dialog"/);
    assert.match(modalUnsetHtml, /aria-modal="true"/);
    assert.match(
      modalUnsetHtml,
      /aria-labelledby="muktiva-advertising-preferences-title"/
    );
    assert.match(
      modalUnsetHtml,
      /<h2[^>]*id="muktiva-advertising-preferences-title"[^>]*>Privacy &amp; Advertising Preferences<\/h2>/
    );
    assert.match(modalUnsetHtml, /aria-label="Close privacy preferences"/);
    assert.match(modalUnsetHtml, />Reject Advertising Cookies</);
    assert.match(modalUnsetHtml, />Save Preferences</);

    // After accepting, reopening via Privacy Preferences exposes Withdraw Consent control
    await privacyConsent.acceptAdvertisingConsent({
      storage: { async read() { return null; }, async write() { return true; } },
    });
    privacyConsent.openAdvertisingPreferences();
    const modalAcceptedHtml = renderWithConsent(
      '/',
      React.createElement(AdvertisingConsentManager)
    );
    assert.match(modalAcceptedHtml, /aria-checked="true"/);
    assert.match(modalAcceptedHtml, />Withdraw Consent</);
    assert.equal(analytics.sanitizeAnalyticsPath('/apply', ''), '/apply');
  });
});
