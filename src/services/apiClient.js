import axios from 'axios';

/**
 * Normalizes VITE_API_BASE_URL by trimming whitespace/trailing slashes and
 * ensuring full origin-only URLs include the backend `/api` mount prefix.
 */
export function normalizeApiBaseUrl(rawValue) {
  const trimmed =
    typeof rawValue === 'string' ? rawValue.trim().replace(/\/+$/, '') : '';
  if (!trimmed) return '';

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.pathname === '' || parsed.pathname === '/') {
        if (import.meta.env?.DEV) {
          console.warn(
            `[API] VITE_API_BASE_URL ("${trimmed}") is missing the "/api" prefix. Normalizing to "${trimmed}/api" to match Express routes.`
          );
        }
        parsed.pathname = '/api';
      }
      return parsed.toString().replace(/\/+$/, '');
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}

const rawBaseUrl = import.meta.env?.VITE_API_BASE_URL;
export const API_BASE_URL = normalizeApiBaseUrl(rawBaseUrl);

let unauthorizedHandler = null;

function resolveRequestTarget(config) {
  const base = config?.baseURL || API_BASE_URL || '';
  const path = config?.url || '';
  if (!base) return path;
  if (/^https?:\/\//i.test(path)) return path;
  const cleanBase = base.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

function isCrossOriginUrl(targetUrl) {
  if (typeof window === 'undefined' || !targetUrl) return false;
  try {
    const resolved = new URL(targetUrl, window.location.origin);
    return resolved.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function isLocalhostApiMisconfiguredOnDeployedSite(targetUrl) {
  if (typeof window === 'undefined' || !targetUrl) return false;
  try {
    const pageHost = window.location.hostname;
    const isPageRemote = pageHost !== 'localhost' && pageHost !== '127.0.0.1';
    const targetHost = new URL(targetUrl, window.location.origin).hostname;
    const isTargetLocal = targetHost === 'localhost' || targetHost === '127.0.0.1';
    return isPageRemote && isTargetLocal;
  } catch {
    return false;
  }
}

/**
 * Allows AuthContext to register a callback that runs when a non-login API call
 * receives a 401 Unauthorized response (e.g., an expired session).
 */
export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

/**
 * Shared Axios instance configured via VITE_API_BASE_URL.
 * Uses withCredentials so HTTP-only cookie sessions work cleanly without
 * storing sensitive tokens in localStorage.
 */
const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    if (!API_BASE_URL) {
      const configError = new Error(
        'API base URL is not configured. Set VITE_API_BASE_URL (ending with /api) in your frontend environment variables.'
      );
      configError.isApiConfigError = true;
      return Promise.reject(configError);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthLoginRequest =
      requestUrl.includes('/auth/dsa/login') ||
      requestUrl.includes('/auth/super-admin/login');
    const isSessionProbe =
      requestUrl === '/auth/me' || requestUrl.endsWith('/auth/me');

    if (import.meta.env?.DEV && !(status === 401 && isSessionProbe)) {
      const cleanPath = resolveRequestTarget(error?.config).split('?')[0];
      console.error('[API Error]', {
        method: (error?.config?.method || 'GET').toUpperCase(),
        path: cleanPath,
        status: status ?? null,
        code: error?.code ?? null,
      });
    }

    // Trigger session-expiration handling only for authenticated endpoints,
    // never for failed credential submissions on login forms.
    if (status === 401 && !isAuthLoginRequest && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

const INTERNAL_ERROR_PATTERNS = [
  /<!doctype/i,
  /<html\b/i,
  /\n\s+at\s+\S+/i,
  /\b(?:ReferenceError|TypeError|SyntaxError|CastError|MongoServerError|MongooseError)\b/i,
  /mongodb(?:\+srv)?:\/\//i,
];

/**
 * Prevents raw HTML error pages, stack traces, or database internals from being
 * surfaced directly to end users in alert banners.
 */
export function sanitizeClientErrorMessage(rawMessage) {
  if (typeof rawMessage !== 'string') return '';
  const trimmed = rawMessage.trim();
  if (!trimmed || trimmed.length > 350) return '';
  if (INTERNAL_ERROR_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return '';
  }
  return trimmed;
}

const HTTP_STATUS_FALLBACK_MESSAGES = {
  401: 'Your session has expired or your credentials could not be verified. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource could not be found.',
  415: 'Invalid request format. Please refresh the page and try again.',
  422: 'Please check the submitted details and try again.',
  429: 'Too many requests in a short period. Please wait a moment and try again.',
};

/**
 * Extracts a safe, consistent user-facing error message from Axios, HTTP, CORS,
 * rate-limit, timeout, or network failures without exposing internal details.
 */
export function extractApiErrorMessage(
  error,
  fallbackMessage = 'Something went wrong while communicating with the server. Please try again.'
) {
  if (!error) return fallbackMessage;

  if (error.isApiConfigError && typeof error.message === 'string') {
    return error.message;
  }

  if (error.response) {
    const { status, data, config } = error.response;

    // Never display raw 5xx internal error details or stack traces to end users.
    if (status >= 500) {
      return 'A server error occurred while processing your request. Please try again shortly.';
    }

    if (data && typeof data === 'object') {
      const { message, error: errText, errors } = data;
      const safePrimary = sanitizeClientErrorMessage(message);
      if (safePrimary) return safePrimary;

      const safeErrText = sanitizeClientErrorMessage(errText);
      if (safeErrText) return safeErrText;

      if (Array.isArray(errors) && errors.length > 0) {
        const firstError = errors[0];
        const rawFirst =
          typeof firstError === 'string' ? firstError : firstError?.message;
        const safeFirst = sanitizeClientErrorMessage(rawFirst);
        if (safeFirst) return safeFirst;
      }
    }

    if (status === 404 && import.meta.env?.DEV) {
      return `API endpoint not found (HTTP 404) at ${resolveRequestTarget(config).split('?')[0]}. Verify VITE_API_BASE_URL includes the /api prefix.`;
    }

    if (HTTP_STATUS_FALLBACK_MESSAGES[status]) {
      return HTTP_STATUS_FALLBACK_MESSAGES[status];
    }

    if (status >= 400) {
      return 'Unable to process this request. Please verify your entries and try again.';
    }
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'The request timed out while waiting for the MUKTIVA server. Please check your connection or try again shortly.';
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'You appear to be offline. Please check your internet connection and try again.';
  }

  if (error.request && !error.response) {
    const targetUrl = resolveRequestTarget(error.config);
    if (isLocalhostApiMisconfiguredOnDeployedSite(targetUrl)) {
      return `This deployed frontend build is still configured to call ${API_BASE_URL}. Update VITE_API_BASE_URL in your Vercel Frontend Environment Variables to your deployed backend URL (ending with /api) and redeploy.`;
    }
    if (isCrossOriginUrl(targetUrl)) {
      return `Unable to complete the request to ${API_BASE_URL || 'the backend server'}. No response was received (this usually indicates a CORS block, failed preflight, or temporary service outage).`;
    }
    return 'Unable to reach the MUKTIVA server right now. Please ensure the backend service is running and try again.';
  }

  const safeDirectMessage = sanitizeClientErrorMessage(error.message);
  if (safeDirectMessage) {
    return safeDirectMessage;
  }

  return fallbackMessage;
}

/**
 * Normalizes any thrown API or validation error while preserving HTTP status,
 * Axios error code, response payload, failure category, and original cause.
 */
export function toApiError(error, fallbackMessage) {
  const message = extractApiErrorMessage(error, fallbackMessage);
  const normalized = new Error(message);
  normalized.status = error?.response?.status ?? error?.status ?? null;
  normalized.code = error?.code ?? null;
  normalized.responseData = error?.response?.data ?? null;
  normalized.category = error?.isApiConfigError
    ? 'config'
    : error?.response
      ? 'http'
      : error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT'
        ? 'timeout'
        : error?.request
          ? 'network_or_cors'
          : 'unknown';
  normalized.cause = error;
  return normalized;
}

export default apiClient;
