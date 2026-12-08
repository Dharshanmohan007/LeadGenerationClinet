import { sanitizeAnalyticsPath } from './analytics';

const PIXEL_ID_PATTERN = /^\d{5,30}$/;
export const DEFAULT_META_PIXEL_ID = '1544828377479579';
export const META_PIXEL_SCRIPT_URL =
  'https://connect.facebook.net/en_US/fbevents.js';

const PUBLIC_META_PAGE_PATHS = new Set([
  '/',
  '/apply',
  '/application-success',
  '/privacy-policy',
  '/terms-and-conditions',
  '/cookie-policy',
  '/accessibility',
  '/acceptable-use',
]);

const PAGE_VIEW_DEDUPE_MS = 1000;
const LEAD_DEDUPE_MS = 3000;

// Separate advertising-tracking consent state.
// Defaults to false: existing Review & Consent only authorizes enquiry/contact
// handling and does NOT grant advertising or Meta Pixel tracking permission.
let advertisingConsentGranted = false;
let advertisingOptedOut = false;
let consentEpoch = 0;

let lastMetaPageViewPath = '';
let lastMetaPageViewTimestamp = 0;
let lastMetaLeadTimestamp = 0;

function hasMetaSdkLoaded(fbqFn) {
  if (typeof fbqFn !== 'function') return false;
  return typeof fbqFn.callMethod === 'function' || !Array.isArray(fbqFn.queue);
}

function configureMetaSpaFlags(fbqFn) {
  if (typeof fbqFn !== 'function') return;
  // Prevent Meta Pixel from auto-attaching SPA pushState listeners that could
  // fire on DSA / Super Admin route changes, while allowing explicit manual
  // PageView calls across React Router public customer transitions.
  fbqFn.disablePushState = true;
  fbqFn.allowDuplicatePageViews = true;
}

/**
 * Returns the validated numeric Meta Pixel ID.
 */
export function getMetaPixelId() {
  const envPixelId =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_META_PIXEL_ID
      ? String(import.meta.env.VITE_META_PIXEL_ID).trim()
      : '';

  if (envPixelId && PIXEL_ID_PATTERN.test(envPixelId)) {
    return envPixelId;
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.__MUKTIVA_META_PIXEL_ID__ === 'string' &&
    PIXEL_ID_PATTERN.test(window.__MUKTIVA_META_PIXEL_ID__.trim())
  ) {
    return window.__MUKTIVA_META_PIXEL_ID__.trim();
  }

  return DEFAULT_META_PIXEL_ID;
}

/**
 * Explicitly reports whether separate advertising-tracking consent has been granted.
 */
export function hasMetaAdvertisingConsent() {
  return advertisingConsentGranted === true && advertisingOptedOut !== true;
}

/**
 * Reports whether the user has explicitly withdrawn/opted out of Meta Pixel tracking.
 */
export function isMetaPixelOptedOut() {
  return advertisingOptedOut === true;
}

/**
 * Withdraws advertising consent safely even if Meta's external script has already loaded:
 * marks local opt-out, clears queued un-dispatched tracking events, and invokes
 * Meta's supported `fbq('consent', 'revoke')` signal without reloading the page.
 */
export function withdrawMetaAdvertisingConsent({ onlyIfInitialized = false } = {}) {
  consentEpoch += 1;
  advertisingConsentGranted = false;
  advertisingOptedOut = true;
  lastMetaPageViewPath = '';
  lastMetaPageViewTimestamp = 0;
  lastMetaLeadTimestamp = 0;

  if (typeof window === 'undefined') {
    return false;
  }

  try {
    window.__MUKTIVA_META_CONSENT_REVOKED__ = true;
    window.__MUKTIVA_META_OPT_OUT__ = true;

    const fbqFn = typeof window.fbq === 'function' ? window.fbq : null;
    const sdkAlreadyLoaded = hasMetaSdkLoaded(fbqFn);
    const shouldNotifyFbq =
      Boolean(fbqFn) &&
      (!onlyIfInitialized || Boolean(window.__MUKTIVA_META_INITIALIZED_ID__));

    if (!sdkAlreadyLoaded) {
      // Case A: Meta SDK has not finished downloading yet. Clear un-executed init
      // state so late-loading SDK scripts cannot run queued init/tracking calls.
      window.__MUKTIVA_META_INITIALIZED_ID__ = undefined;
    }

    if (shouldNotifyFbq && fbqFn) {
      if (!sdkAlreadyLoaded && Array.isArray(fbqFn.queue)) {
        fbqFn.queue = [];
      } else if (Array.isArray(fbqFn.queue)) {
        fbqFn.queue = fbqFn.queue.filter((queuedArgs) => {
          const command = queuedArgs?.[0];
          return command !== 'track' && command !== 'trackCustom';
        });
      }
      configureMetaSpaFlags(fbqFn);
      fbqFn('consent', 'revoke');
    }
  } catch {
    // Privacy opt-out must never throw even if window.fbq is blocked or read-only.
  }

  return true;
}

/**
 * Updates advertising-tracking consent state (intended solely for an approved
 * privacy/cookie consent mechanism, never inferred from loan enquiry consent).
 */
export function setMetaAdvertisingConsent(granted) {
  if (granted === true) {
    const wasRevoked =
      advertisingOptedOut === true ||
      (typeof window !== 'undefined' &&
        window.__MUKTIVA_META_CONSENT_REVOKED__ === true);

    consentEpoch += 1;
    advertisingOptedOut = false;
    advertisingConsentGranted = true;

    if (typeof window !== 'undefined') {
      try {
        window.__MUKTIVA_META_CONSENT_REVOKED__ = false;
        window.__MUKTIVA_META_OPT_OUT__ = false;
        if (wasRevoked && typeof window.fbq === 'function') {
          configureMetaSpaFlags(window.fbq);
          window.fbq('consent', 'grant');
        }
      } catch {
        // Ignore blocked/read-only fbq gracefully.
      }
    }
    return true;
  }

  withdrawMetaAdvertisingConsent();
  return false;
}

function resolveEligiblePublicMetaRoute({
  path = '/',
  search = '',
  pageCategory = 'customer',
} = {}) {
  if (pageCategory !== 'customer') {
    return { eligible: false, sanitizedPath: '' };
  }

  const sanitizedFull = sanitizeAnalyticsPath(path, search);
  const sanitizedPathOnly = sanitizedFull.split('?')[0];

  if (
    sanitizedPathOnly === '/dsa' ||
    sanitizedPathOnly.startsWith('/dsa/') ||
    sanitizedPathOnly === '/super-admin' ||
    sanitizedPathOnly.startsWith('/super-admin/')
  ) {
    return { eligible: false, sanitizedPath: sanitizedPathOnly };
  }

  if (!PUBLIC_META_PAGE_PATHS.has(sanitizedPathOnly)) {
    return { eligible: false, sanitizedPath: sanitizedPathOnly };
  }

  return { eligible: true, sanitizedPath: sanitizedPathOnly };
}

/**
 * Checks whether a given route is an allowlisted public customer page
 * eligible for Meta Pixel PageView tracking.
 */
export function isPublicMetaRouteEligible(routeInfo = {}) {
  return resolveEligiblePublicMetaRoute(routeInfo).eligible;
}

/**
 * Lazily initializes the external Meta Pixel script and configures pixel state once.
 * No-ops safely when advertising consent is disabled, in SSR, or when blocked.
 */
export function initializeMetaPixel() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  if (!hasMetaAdvertisingConsent()) {
    return false;
  }

  const pixelId = getMetaPixelId();
  if (!pixelId) {
    return false;
  }

  try {
    if (
      window.__MUKTIVA_META_INITIALIZED_ID__ === pixelId &&
      typeof window.fbq === 'function'
    ) {
      configureMetaSpaFlags(window.fbq);
      return true;
    }

    if (typeof window.fbq !== 'function') {
      const fbqShim = function fbq() {
        const command = arguments[0];
        if (
          (advertisingOptedOut || !advertisingConsentGranted) &&
          command !== 'consent'
        ) {
          return;
        }
        if (fbqShim.callMethod) {
          fbqShim.callMethod.apply(fbqShim, arguments);
        } else {
          fbqShim.queue.push(arguments);
        }
      };
      if (!window._fbq) {
        window._fbq = fbqShim;
      }
      fbqShim.push = fbqShim;
      fbqShim.loaded = true;
      fbqShim.version = '2.0';
      fbqShim.queue = [];
      window.fbq = fbqShim;
    }

    configureMetaSpaFlags(window.fbq);

    const existingScript = document.querySelector?.(
      `script[src="${META_PIXEL_SCRIPT_URL}"], script[src*="connect.facebook.net/en_US/fbevents.js"]`
    );

    if (!existingScript) {
      if (!document.head || typeof document.createElement !== 'function') {
        return false;
      }
      const script = document.createElement('script');
      script.async = true;
      script.src = META_PIXEL_SCRIPT_URL;
      script.onload = () => {
        try {
          if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
            configureMetaSpaFlags(window.fbq);
          }
          if (advertisingOptedOut || !advertisingConsentGranted) {
            if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
              if (!hasMetaSdkLoaded(window.fbq) && Array.isArray(window.fbq.queue)) {
                window.fbq.queue = [];
              }
              window.fbq('consent', 'revoke');
            }
          }
        } catch {
          // Never interrupt the app if late-load lifecycle encounters blocked fbq.
        }
      };
      script.onerror = () => {
        // Browser ad/tracker blockers or network errors must never disrupt the app.
      };
      document.head.appendChild(script);
    }

    if (window.__MUKTIVA_META_INITIALIZED_ID__ !== pixelId) {
      // Disable Meta Automatic Advanced Matching / DOM auto-capture so financial
      // enquiry inputs are never scraped automatically.
      window.fbq('set', 'autoConfig', false, pixelId);
      window.fbq('init', pixelId);
      window.__MUKTIVA_META_INITIALIZED_ID__ = pixelId;
      window.__MUKTIVA_META_PIXEL_ID__ = pixelId;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Tracks a standard Meta Pixel PageView event strictly on allowlisted public
 * customer routes when advertising consent is active.
 */
export function trackMetaPageView({
  path = '/',
  search = '',
  pageCategory = 'customer',
} = {}) {
  if (typeof window === 'undefined') return false;
  if (!hasMetaAdvertisingConsent()) return false;

  const { eligible, sanitizedPath } = resolveEligiblePublicMetaRoute({
    path,
    search,
    pageCategory,
  });
  if (!eligible) return false;

  const now = Date.now();
  if (
    lastMetaPageViewPath === sanitizedPath &&
    now - lastMetaPageViewTimestamp < PAGE_VIEW_DEDUPE_MS
  ) {
    return false;
  }

  try {
    const pixelId = getMetaPixelId();
    if (!pixelId) return false;

    if (window.__MUKTIVA_META_INITIALIZED_ID__ !== pixelId) {
      const initialized = initializeMetaPixel();
      if (!initialized) return false;
    }

    const fbqFn = typeof window.fbq === 'function' ? window.fbq : null;
    if (!fbqFn) return false;

    configureMetaSpaFlags(fbqFn);

    // Emit standard PageView with no custom parameters or query-string PII.
    fbqFn('track', 'PageView');
    lastMetaPageViewPath = sanitizedPath;
    lastMetaPageViewTimestamp = now;
    return true;
  } catch {
    return false;
  }
}

/**
 * Tracks Meta's standard Lead event ONLY after backend confirmation returned
 * a valid official reference ID, without transmitting any customer PII.
 */
export function trackMetaLead({ hasReferenceId = false } = {}) {
  if (typeof window === 'undefined') return false;
  if (!hasMetaAdvertisingConsent()) return false;
  if (hasReferenceId !== true) return false;

  const now = Date.now();
  if (now - lastMetaLeadTimestamp < LEAD_DEDUPE_MS) {
    return false;
  }

  try {
    const pixelId = getMetaPixelId();
    if (!pixelId) return false;

    if (window.__MUKTIVA_META_INITIALIZED_ID__ !== pixelId) {
      const initialized = initializeMetaPixel();
      if (!initialized) return false;
    }

    const fbqFn = typeof window.fbq === 'function' ? window.fbq : null;
    if (!fbqFn) return false;

    // Intentionally pass no customer information or reference ID parameters.
    fbqFn('track', 'Lead');
    lastMetaLeadTimestamp = now;
    return true;
  } catch {
    return false;
  }
}

/**
 * Resets module-level consent and deduplication state cleanly for unit tests.
 */
export function resetMetaPixelStateForTesting() {
  consentEpoch = 0;
  advertisingConsentGranted = false;
  advertisingOptedOut = false;
  lastMetaPageViewPath = '';
  lastMetaPageViewTimestamp = 0;
  lastMetaLeadTimestamp = 0;
}
