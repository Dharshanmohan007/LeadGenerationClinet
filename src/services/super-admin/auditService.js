import apiClient, { toApiError } from '../apiClient';
import { OBJECT_ID_REGEX } from '../../config/super-admin/auditConfig';

function buildValidatedAuditQueryParams(filters = {}, { allowCategory = true } = {}) {
  const params = {};

  if (allowCategory && filters.category && filters.category !== 'all') {
    if (['auth', 'account', 'security'].includes(filters.category)) {
      params.category = filters.category;
    }
  }

  if (filters.eventType && filters.eventType !== 'all') {
    params.eventType = String(filters.eventType).trim();
  }

  if (filters.outcome && filters.outcome !== 'all') {
    if (['success', 'failure'].includes(filters.outcome)) {
      params.outcome = filters.outcome;
    }
  }

  if (typeof filters.actorUserId === 'string') {
    const actor = filters.actorUserId.trim();
    if (actor) {
      if (!OBJECT_ID_REGEX.test(actor)) {
        const err = new Error('Actor User ID must be a valid 24-character hex ID.');
        err.status = 400;
        throw err;
      }
      params.actorUserId = actor;
    }
  }

  if (typeof filters.targetUserId === 'string') {
    const target = filters.targetUserId.trim();
    if (target) {
      if (!OBJECT_ID_REGEX.test(target)) {
        const err = new Error('Target User ID must be a valid 24-character hex ID.');
        err.status = 400;
        throw err;
      }
      params.targetUserId = target;
    }
  }

  const dateFrom = typeof filters.dateFrom === 'string' ? filters.dateFrom.trim() : '';
  const dateTo = typeof filters.dateTo === 'string' ? filters.dateTo.trim() : '';

  if (dateFrom && dateTo) {
    const fromMs = new Date(dateFrom).getTime();
    const toMs = new Date(dateTo).getTime();
    if (!Number.isNaN(fromMs) && !Number.isNaN(toMs) && fromMs > toMs) {
      const err = new Error('From Date cannot be later than To Date.');
      err.status = 400;
      throw err;
    }
  }

  if (dateFrom) params.dateFrom = dateFrom;
  if (dateTo) params.dateTo = dateTo;

  params.sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

  const parsedPage = Number(filters.page);
  params.page =
    Number.isInteger(parsedPage) && parsedPage >= 1 && parsedPage <= 10000
      ? parsedPage
      : 1;

  const parsedLimit = Number(filters.limit);
  params.limit =
    Number.isInteger(parsedLimit) && parsedLimit >= 1
      ? Math.min(parsedLimit, 50)
      : 20;

  return params;
}

function normalizeAuditListResponse(responsePayload, fallbackPage = 1, fallbackLimit = 20) {
  const payload = responsePayload?.data || {};
  const items = Array.isArray(payload.items) ? payload.items : [];
  const rawPagination = payload.pagination || {};

  const limit = Math.min(
    Math.max(Number(rawPagination.limit) || fallbackLimit, 1),
    50
  );
  const page = Math.max(Number(rawPagination.page) || fallbackPage, 1);
  const total = Math.max(Number(rawPagination.total) || 0, 0);
  const totalPages = Math.max(
    Number(rawPagination.totalPages) || Math.ceil(total / limit) || 1,
    1
  );

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches paginated, sanitized security audit log entries for Super Admins.
 * Never persists results to browser storage or logs sensitive payloads.
 */
export async function fetchAuditLogs(filters = {}, { signal } = {}) {
  const params = buildValidatedAuditQueryParams(filters, { allowCategory: true });
  try {
    const response = await apiClient.get('/super-admin/audit-logs', {
      params,
      signal,
    });
    return normalizeAuditListResponse(response.data, params.page, params.limit);
  } catch (error) {
    if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
      throw error;
    }
    throw toApiError(error, 'Unable to load security audit logs right now.');
  }
}

/**
 * Fetches paginated authentication & session lifecycle history from
 * GET /api/super-admin/login-history.
 */
export async function fetchLoginHistory(filters = {}, { signal } = {}) {
  const params = buildValidatedAuditQueryParams(filters, { allowCategory: false });
  try {
    const response = await apiClient.get('/super-admin/login-history', {
      params,
      signal,
    });
    return normalizeAuditListResponse(response.data, params.page, params.limit);
  } catch (error) {
    if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
      throw error;
    }
    throw toApiError(error, 'Unable to load authentication and login history.');
  }
}

/**
 * Loads authoritative server-side totals (`pagination.total`) and recent entries
 * for the Super Admin dashboard using existing Phase 8 endpoints only.
 */
export async function fetchSecurityOverview({ signal } = {}) {
  const [auditData, loginData, securityCategoryData] = await Promise.all([
    fetchAuditLogs({ limit: 5, page: 1, sortOrder: 'desc' }, { signal }),
    fetchLoginHistory({ limit: 5, page: 1, sortOrder: 'desc' }, { signal }),
    fetchAuditLogs(
      { category: 'security', limit: 1, page: 1, sortOrder: 'desc' },
      { signal }
    ),
  ]);

  return {
    totals: {
      auditEvents: auditData.pagination.total,
      loginHistoryEvents: loginData.pagination.total,
      securityGuardEvents: securityCategoryData.pagination.total,
    },
    recentAuditLogs: auditData.items,
    recentLoginHistory: loginData.items,
  };
}
