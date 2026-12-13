const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/i;
const GTAG_SCRIPT_BASE = 'https://www.googletagmanager.com/gtag/js';

const ALLOWED_EVENT_PARAMS = new Set([
  'page_path',
  'page_location',
  'page_title',
  'page_category',
  'user_type',
  'form_type',
  'method',
  'source',
  'old_status',
  'new_status',
  'action_type',
  'step_number',
  'period',
  'send_to',
]);

const SAFE_QUERY_VALUES = {
  source: new Set(['website', 'cibil', 'bank_rejected', 'manual', 'deleted']),
  status: new Set([
    'new',
    'contacted',
    'in_progress',
    'follow_up_required',
    'qualified',
    'converted',
    'rejected',
    'closed',
  ]),
};

const KNOWN_ENQUIRY_CHANNELS = new Set([
  'website',
  'cibil',
  'bank-rejected',
  'manual',
  'deleted',
]);

const ENV_MEASUREMENT_ID =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_GA_MEASUREMENT_ID
    ? String(import.meta.env.VITE_GA_MEASUREMENT_ID).trim()
    : '';

let lastPageViewFingerprint = '';
let lastPageViewTimestamp = 0;

function getMeasurementId() {
  if (ENV_MEASUREMENT_ID && MEASUREMENT_ID_PATTERN.test(ENV_MEASUREMENT_ID)) {
    return ENV_MEASUREMENT_ID;
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.__MUKTIVA_GA_ID__ === 'string' &&
    MEASUREMENT_ID_PATTERN.test(window.__MUKTIVA_GA_ID__.trim())
  ) {
    return window.__MUKTIVA_GA_ID__.trim();
  }
  return '';
}

function containsPotentialPii(value) {
  if (typeof value !== 'string') return false;
  if (/@/.test(value)) return true;
  if (/\bLF-\d{8}-[A-Z0-9]+\b/i.test(value)) return true;
  if (/\b[6-9]\d{9}\b/.test(value)) return true;
  if (/\bBearer\s+\S+/i.test(value)) return true;
  return false;
}

/**
 * Strips dynamic tokens, MongoDB ObjectIds, reference IDs, and free-text
 * search query parameters so URLs sent to GA4 never expose PII or secrets.
 */
export function sanitizeAnalyticsPath(pathname = '/', search = '') {
  const rawPath = typeof pathname === 'string' && pathname.trim() ? pathname.trim() : '/';
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const segments = normalizedPath.split('/').filter(Boolean);

  if (
    segments[0] === 'dsa' &&
    segments[1] === 'reset-password' &&
    segments.length >= 3
  ) {
    segments[2] = ':token';
  }

  if (
    segments[0] === 'dsa' &&
    segments[1] === 'enquiries' &&
    segments.length >= 3 &&
    !KNOWN_ENQUIRY_CHANNELS.has(segments[2])
  ) {
    segments[2] = ':id';
  }

  const safePath = `/${segments.join('/')}`;
  const safeParams = new URLSearchParams();

  if (typeof search === 'string' && search.trim()) {
    const incoming = new URLSearchParams(search);
    Object.entries(SAFE_QUERY_VALUES).forEach(([key, allowedSet]) => {
      const val = incoming.get(key);
      if (val && allowedSet.has(val)) {
        safeParams.set(key, val);
      }
    });
  }

  const safeQueryString = safeParams.toString();
  return safeQueryString ? `${safePath}?${safeQueryString}` : safePath;
}

/**
 * Restricts event parameters to an explicit categorical/behavioural allowlist
 * and drops any unexpected or potentially identifying values.
 */
export function sanitizeEventParams(rawParams = {}) {
  if (!rawParams || typeof rawParams !== 'object') return {};

  const sanitized = {};
  Object.entries(rawParams).forEach(([key, val]) => {
    if (!ALLOWED_EVENT_PARAMS.has(key)) return;
    if (val === undefined || val === null || val === '') return;

    if (typeof val === 'number') {
      if (Number.isFinite(val)) {
        sanitized[key] = val;
      }
      return;
    }

    if (typeof val === 'boolean') {
      sanitized[key] = val;
      return;
    }

    const strVal = String(val).trim().slice(0, 200);
    if (!strVal) return;

    const isUrlField = key === 'page_path' || key === 'page_location';
    if (!isUrlField && containsPotentialPii(strVal)) {
      return;
    }

    sanitized[key] = strVal;
  });

  return sanitized;
}

function getGtagFn() {
  if (typeof window === 'undefined') return null;
  return typeof window.gtag === 'function' ? window.gtag : null;
}

export function isAnalyticsOptedOut(measurementId = getMeasurementId()) {
  if (typeof window === 'undefined' || !measurementId) return false;
  return window[`ga-disable-${measurementId}`] === true;
}

/**
 * Ensures GA4 gtag.js is initialized exactly once for the configured
 * Measurement ID without duplicating tags loaded from index.html.
 */
export function initializeAnalytics() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const measurementId = getMeasurementId();
  if (!measurementId || isAnalyticsOptedOut(measurementId)) {
    return false;
  }

  try {
    if (window.__MUKTIVA_GA_INITIALIZED_ID__ === measurementId) {
      return true;
    }

    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
    }

    const existingScript = document.querySelector(
      `script[src*="${GTAG_SCRIPT_BASE}"][src*="${measurementId}"]`
    );

    if (existingScript) {
      if (window.__MUKTIVA_GA_ID__ !== measurementId) {
        window.gtag('config', measurementId, { send_page_view: false });
      }
      window.__MUKTIVA_GA_INITIALIZED_ID__ = measurementId;
      return true;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `${GTAG_SCRIPT_BASE}?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);

    window.gtag('js', new Date());
    window.gtag('config', measurementId, { send_page_view: false });
    window.__MUKTIVA_GA_ID__ = measurementId;
    window.__MUKTIVA_GA_INITIALIZED_ID__ = measurementId;
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely dispatches a sanitized GA4 event; never throws if GA is blocked.
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || !eventName) return;

  const measurementId = getMeasurementId();
  if (!measurementId || isAnalyticsOptedOut(measurementId)) return;

  try {
    if (window.__MUKTIVA_GA_INITIALIZED_ID__ !== measurementId) {
      initializeAnalytics();
    }

    const gtag = getGtagFn();
    if (!gtag) return;

    const cleanParams = sanitizeEventParams({
      ...params,
      send_to: measurementId,
    });

    gtag('event', String(eventName), cleanParams);
  } catch {
    // Analytics must never interrupt user flows when blocked by browser privacy tools.
  }
}

/**
 * Tracks SPA route views manually (automatic gtag page_view is disabled).
 * Deduplicates rapid identical dispatches (e.g. React StrictMode double mounts).
 */
export function trackPageView({
  path = '/',
  search = '',
  title,
  pageCategory = 'customer',
  userType = 'customer',
  isAdminDashboard = false,
} = {}) {
  if (typeof window === 'undefined') return;

  const sanitizedPath = sanitizeAnalyticsPath(path, search);
  const resolvedTitle =
    typeof title === 'string' && title.trim()
      ? title.trim()
      : typeof document !== 'undefined'
        ? document.title
        : 'MUKTIVA';
  const safeLocation = `${window.location.origin}${sanitizedPath}`;

  const fingerprint = `${sanitizedPath}|${pageCategory}|${userType}|${isAdminDashboard}`;
  const now = Date.now();
  if (
    fingerprint === lastPageViewFingerprint &&
    now - lastPageViewTimestamp < 1000
  ) {
    return;
  }
  lastPageViewFingerprint = fingerprint;
  lastPageViewTimestamp = now;

  trackEvent('page_view', {
    page_path: sanitizedPath,
    page_location: safeLocation,
    page_title: resolvedTitle,
    page_category: pageCategory,
    user_type: userType,
  });

  if (isAdminDashboard) {
    trackEvent('admin_page_view', {
      page_path: sanitizedPath,
      page_location: safeLocation,
      page_title: resolvedTitle,
      page_category: 'admin',
      user_type: userType,
    });
  }
}

export function trackLogin({
  userType = 'customer',
  method = 'email_password',
} = {}) {
  const eventName =
    userType === 'dsa'
      ? 'dsa_login'
      : userType === 'super_admin'
        ? 'admin_login'
        : 'login';

  trackEvent(eventName, {
    user_type: userType,
    page_category: userType === 'customer' ? 'customer' : 'admin',
    method,
  });
}

export function trackSignup({
  userType = 'customer',
  method = 'registration_form',
} = {}) {
  const eventName = userType === 'dsa' ? 'dsa_signup' : 'sign_up';

  trackEvent(eventName, {
    user_type: userType,
    page_category: userType === 'customer' ? 'customer' : 'admin',
    method,
  });
}

export function trackLogout({ userType = 'customer' } = {}) {
  trackEvent('logout', {
    user_type: userType,
    page_category: userType === 'customer' ? 'customer' : 'admin',
  });
}

export function trackApplicationStart({
  formType = 'personal_loan_enquiry',
} = {}) {
  trackEvent('application_start', {
    user_type: 'customer',
    page_category: 'customer',
    form_type: formType,
  });
}

export function trackApplicationSubmit({
  formType = 'personal_loan_enquiry',
} = {}) {
  trackEvent('application_submit', {
    user_type: 'customer',
    page_category: 'customer',
    form_type: formType,
  });
}

export function trackEnquiryStart({
  formType = 'personal_loan_enquiry',
} = {}) {
  trackEvent('enquiry_form_start', {
    user_type: 'customer',
    page_category: 'customer',
    form_type: formType,
  });
  trackApplicationStart({ formType });
}

export function trackEnquirySubmit({
  formType = 'personal_loan_enquiry',
} = {}) {
  trackEvent('enquiry_form_submit', {
    user_type: 'customer',
    page_category: 'customer',
    form_type: formType,
  });
  trackApplicationSubmit({ formType });
}

export function trackAdminStatusChange({
  oldStatus,
  newStatus,
  actionType = 'status_update',
  source = 'website',
  userType = 'dsa',
} = {}) {
  if (!newStatus || oldStatus === newStatus) return;

  trackEvent('enquiry_status_changed', {
    user_type: userType,
    page_category: 'admin',
    old_status: oldStatus || 'unknown',
    new_status: newStatus,
    action_type: actionType,
    source,
  });
}

export function trackEnquiryViewed({
  source = 'website',
  userType = 'dsa',
} = {}) {
  trackEvent('enquiry_viewed', {
    user_type: userType,
    page_category: 'admin',
    source,
    action_type: 'view_detail',
  });
}

export function trackEnquiryAssigned({
  source = 'website',
  userType = 'super_admin',
} = {}) {
  trackEvent('enquiry_assigned', {
    user_type: userType,
    page_category: 'admin',
    source,
    action_type: 'assign_dsa',
  });
}
