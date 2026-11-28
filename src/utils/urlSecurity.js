export const SAFE_EXTERNAL_LINK_REL = 'noopener noreferrer';

const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;
const TELEGRAM_ALLOWED_HOSTS = new Set(['t.me', 'telegram.me']);

/**
 * Validates and normalizes an external URL before using it in anchor tags or
 * navigation. Rejects dangerous schemes (`javascript:`, `data:`, `vbscript:`,
 * `file:`), protocol-relative (`//`) URLs, and unapproved protocols/hosts.
 */
export function sanitizeExternalUrl(
  rawUrl,
  { allowedProtocols = ['https:'], allowedHosts = null } = {}
) {
  if (typeof rawUrl !== 'string') return '';

  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('//') || CONTROL_CHAR_REGEX.test(trimmed)) {
    return '';
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }

  const normalizedProtocol = parsed.protocol.toLowerCase();
  if (!allowedProtocols.includes(normalizedProtocol)) {
    return '';
  }

  if (allowedHosts) {
    const allowedSet =
      allowedHosts instanceof Set
        ? allowedHosts
        : new Set(Array.from(allowedHosts, (h) => String(h).toLowerCase()));
    if (!allowedSet.has(parsed.hostname.toLowerCase())) {
      return '';
    }
  }

  return parsed.href;
}

/**
 * Ensures Telegram bot deep-linking URLs received from backend/API responses
 * strictly use HTTPS and official `t.me` / `telegram.me` domains.
 */
export function getSafeTelegramLinkingUrl(rawUrl) {
  return sanitizeExternalUrl(rawUrl, {
    allowedProtocols: ['https:'],
    allowedHosts: TELEGRAM_ALLOWED_HOSTS,
  });
}

/**
 * Validates an internal SPA redirect target (e.g. from `location.state.from`)
 * to prevent open redirects or cross-portal mismatches after login.
 */
export function getSafeInternalRedirectPath(
  rawPath,
  fallbackPath = '/dsa/dashboard',
  requiredPrefix = ''
) {
  if (typeof rawPath !== 'string') return fallbackPath;

  const trimmed = rawPath.trim();
  if (
    !trimmed ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    CONTROL_CHAR_REGEX.test(trimmed)
  ) {
    return fallbackPath;
  }

  if (
    requiredPrefix &&
    trimmed !== requiredPrefix &&
    !trimmed.startsWith(`${requiredPrefix}/`)
  ) {
    return fallbackPath;
  }

  return trimmed;
}
