import { formatDateTime, formatRelativeTime } from '../dsa/enquiryConfig';

export const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const AUDIT_CATEGORY_META = {
  auth: {
    key: 'auth',
    label: 'Authentication',
    badgeClass: 'bg-sky-50 text-sky-800 ring-sky-200',
  },
  account: {
    key: 'account',
    label: 'Account Admin',
    badgeClass: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  },
  security: {
    key: 'security',
    label: 'Security Guard',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
};

export const AUDIT_OUTCOME_META = {
  success: {
    key: 'success',
    label: 'Success',
    badgeClass: 'bg-lf-green-soft text-lf-green-dark ring-lf-green-border',
  },
  failure: {
    key: 'failure',
    label: 'Failure',
    badgeClass: 'bg-rose-50 text-[#b42318] ring-rose-200',
  },
};

export const ACTOR_ROLE_LABELS = {
  dsa: 'DSA Partner',
  super_admin: 'Super Admin',
  anonymous: 'Anonymous / Unauthenticated',
  unknown: 'Unknown Role',
};

export const AUDIT_EVENT_META = {
  'auth.login_success': {
    label: 'Successful Sign In',
    category: 'auth',
    tone: 'success',
    badgeClass: 'bg-lf-green-soft text-lf-green-dark ring-lf-green-border',
    description: 'User authenticated and received a new session.',
  },
  'auth.login_failure': {
    label: 'Failed Sign-In Attempt',
    category: 'auth',
    tone: 'failure',
    badgeClass: 'bg-rose-50 text-[#b42318] ring-rose-200',
    description: 'Sign-in attempt was rejected before issuing a session.',
  },
  'auth.logout': {
    label: 'Signed Out',
    category: 'auth',
    tone: 'neutral',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    description: 'Authenticated user ended an active session.',
  },
  'auth.password_change': {
    label: 'Password Change',
    category: 'auth',
    tone: 'neutral',
    badgeClass: 'bg-sky-50 text-sky-800 ring-sky-200',
    description: 'Authenticated password change attempt.',
  },
  'auth.password_reset_request': {
    label: 'Password Reset Requested',
    category: 'auth',
    tone: 'neutral',
    badgeClass: 'bg-sky-50 text-sky-800 ring-sky-200',
    description: 'DSA password reset request processed.',
  },
  'auth.password_reset_complete': {
    label: 'Password Reset Completed',
    category: 'auth',
    tone: 'neutral',
    badgeClass: 'bg-sky-50 text-sky-800 ring-sky-200',
    description: 'Password reset token verification attempt.',
  },
  'auth.session_expired': {
    label: 'Session Expired',
    category: 'auth',
    tone: 'warning',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
    description: 'Expired session cookie was rejected and removed.',
  },
  'auth.session_revoked': {
    label: 'Session Revoked',
    category: 'auth',
    tone: 'failure',
    badgeClass: 'bg-rose-50 text-[#b42318] ring-rose-200',
    description: 'Session invalidated due to role mismatch or inactive account.',
  },
  'account.dsa_created': {
    label: 'DSA Account Created',
    category: 'account',
    tone: 'neutral',
    badgeClass: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
    description: 'New DSA registration submitted in pending state.',
  },
  'account.dsa_approved': {
    label: 'DSA Account Approved',
    category: 'account',
    tone: 'success',
    badgeClass: 'bg-lf-green-soft text-lf-green-dark ring-lf-green-border',
    description: 'Pending DSA account approved for portal access.',
  },
  'account.dsa_rejected': {
    label: 'DSA Account Rejected',
    category: 'account',
    tone: 'failure',
    badgeClass: 'bg-rose-50 text-[#b42318] ring-rose-200',
    description: 'Pending DSA application marked inactive.',
  },
  'account.dsa_activated': {
    label: 'DSA Account Activated',
    category: 'account',
    tone: 'success',
    badgeClass: 'bg-lf-green-soft text-lf-green-dark ring-lf-green-border',
    description: 'Previously inactive DSA account restored to active status.',
  },
  'account.dsa_deactivated': {
    label: 'DSA Account Deactivated',
    category: 'account',
    tone: 'warning',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
    description: 'DSA account deactivated and existing sessions cleared.',
  },
  'account.dsa_status_updated': {
    label: 'Account Status Updated',
    category: 'account',
    tone: 'neutral',
    badgeClass: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
    description: 'Super Admin changed a DSA account status.',
  },
  'account.dsa_profile_updated': {
    label: 'DSA Profile Updated',
    category: 'account',
    tone: 'neutral',
    badgeClass: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
    description: 'DSA updated allowed profile fields.',
  },
  'security.unauthorized_access': {
    label: 'Unauthorized Access Blocked',
    category: 'security',
    tone: 'warning',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
    description: 'Protected route requested without a valid active session.',
  },
  'security.forbidden_role_access': {
    label: 'Forbidden Role Access Blocked',
    category: 'security',
    tone: 'failure',
    badgeClass: 'bg-rose-50 text-[#b42318] ring-rose-200',
    description: 'Authenticated user attempted to reach another role portal.',
  },
  'security.admin_protection_blocked': {
    label: 'Admin Protection Triggered',
    category: 'security',
    tone: 'failure',
    badgeClass: 'bg-rose-50 text-[#b42318] ring-rose-200',
    description: 'Blocked self-modification or peer Super Admin status mutation.',
  },
  'security.csrf_blocked': {
    label: 'CSRF Origin/Referer Blocked',
    category: 'security',
    tone: 'failure',
    badgeClass: 'bg-rose-50 text-[#b42318] ring-rose-200',
    description: 'State-changing request rejected by Origin/Referer validation.',
  },
};

export const LOGIN_HISTORY_EVENT_TYPES = [
  'auth.login_success',
  'auth.login_failure',
  'auth.logout',
  'auth.session_expired',
  'auth.session_revoked',
];

export const AUDIT_EVENT_OPTIONS = Object.entries(AUDIT_EVENT_META).map(
  ([value, meta]) => ({
    value,
    label: meta.label,
    category: meta.category,
  })
);

export const LOGIN_HISTORY_EVENT_OPTIONS = LOGIN_HISTORY_EVENT_TYPES.map((value) => ({
  value,
  label: AUDIT_EVENT_META[value]?.label || value,
}));

export const REASON_LABELS = {
  invalid_credentials: 'Invalid credentials',
  account_pending: 'Account pending approval',
  account_inactive: 'Account inactive',
  role_mismatch: 'Portal role mismatch',
  current_password_incorrect: 'Incorrect current password',
  invalid_or_expired_token: 'Invalid or expired reset link',
  self_modification_forbidden: 'Self-modification blocked',
  peer_super_admin_protected: 'Peer Super Admin protected',
  untrusted_origin: 'Untrusted Origin header',
  untrusted_referer: 'Untrusted Referer header',
  missing_origin_and_referer: 'Missing Origin and Referer',
  missing_cookie: 'No session cookie',
  session_not_found: 'Session not found',
  expired: 'Session expired',
  user_not_active: 'Account inactive',
  session_role_mismatch: 'Session role mismatch',
};

export function getAuditEventMeta(eventType) {
  return (
    AUDIT_EVENT_META[eventType] || {
      label: eventType || 'Audit Event',
      category: 'security',
      tone: 'neutral',
      badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
      description: '',
    }
  );
}

export function getActorRoleLabel(role) {
  return ACTOR_ROLE_LABELS[role] || 'Unknown Role';
}

export function formatCompactId(idValue) {
  if (!idValue || typeof idValue !== 'string') return '—';
  if (idValue.length <= 14) return idValue;
  return `${idValue.slice(0, 6)}…${idValue.slice(-4)}`;
}

/**
 * Formats safe display copy for an actor in audit / login history tables.
 * Never infers or fabricates an email/identity when the backend omits actorUserId
 * (for example, rejected login attempts where user credentials are discarded).
 */
export function formatAuditActorDisplay(item) {
  if (!item || typeof item !== 'object') {
    return { primary: '—', secondary: '', fullId: '' };
  }

  if (item.actorUserId) {
    return {
      primary: item.actorName || `User ${formatCompactId(item.actorUserId)}`,
      secondary: getActorRoleLabel(item.actorRole),
      fullId: item.actorUserId,
    };
  }

  if (item.eventType === 'auth.login_failure') {
    return {
      primary: 'Undisclosed / Unrecognized Attempt',
      secondary: 'Submitted email intentionally not retained',
      fullId: '',
    };
  }

  return {
    primary: getActorRoleLabel(item.actorRole),
    secondary: item.actorRole === 'anonymous' ? 'No authenticated user ID' : '',
    fullId: '',
  };
}

/**
 * Produces a concise, privacy-safe summary of sanitized diagnostic metadata
 * without rendering raw MongoDB documents.
 */
export function formatSafeMetadataSummary(metadata = {}) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return [];
  }

  const tags = [];

  if (metadata.reason) {
    tags.push(REASON_LABELS[metadata.reason] || metadata.reason);
  }
  if (metadata.fromStatus && metadata.toStatus) {
    tags.push(`${metadata.fromStatus} -> ${metadata.toStatus}`);
  } else if (metadata.toStatus) {
    tags.push(`Status: ${metadata.toStatus}`);
  }
  if (Array.isArray(metadata.updatedFields) && metadata.updatedFields.length > 0) {
    tags.push(`Fields: ${metadata.updatedFields.join(', ')}`);
  }
  if (metadata.portal) {
    tags.push(`Portal: ${metadata.portal}`);
  }
  if (metadata.method && metadata.path) {
    tags.push(`${metadata.method} ${metadata.path}`);
  }
  if (metadata.sessionsRevoked === true) {
    tags.push('Sessions revoked');
  }

  return tags.slice(0, 3);
}

/**
 * Parses sanitized user-agent text into a concise browser/platform label while
 * preserving a truncated title for inspection.
 */
export function formatUserAgentSummary(userAgent = '') {
  if (typeof userAgent !== 'string' || !userAgent.trim()) {
    return { summary: '—', title: '' };
  }
  const clean = userAgent.trim();
  const browser = /Edg\//.test(clean)
    ? 'Edge'
    : /Chrome\//.test(clean)
      ? 'Chrome'
      : /Firefox\//.test(clean)
        ? 'Firefox'
        : /Safari\//.test(clean) && !/Chrome\//.test(clean)
          ? 'Safari'
          : /Node|undici|axios/i.test(clean)
            ? 'API Client'
            : 'Browser / Client';

  const os = /Windows/i.test(clean)
    ? 'Windows'
    : /Mac OS X|Macintosh/i.test(clean)
      ? 'macOS'
      : /Android/i.test(clean)
        ? 'Android'
        : /iPhone|iPad|iOS/i.test(clean)
          ? 'iOS'
          : /Linux/i.test(clean)
            ? 'Linux'
            : '';

  return {
    summary: os ? `${browser} (${os})` : browser,
    title: clean.slice(0, 160),
  };
}

export function formatAuditTimestamp(isoString) {
  return {
    formatted: formatDateTime(isoString),
    relative: formatRelativeTime(isoString),
  };
}

export function validateAuditFilterInputs({
  actorUserId = '',
  targetUserId = '',
  dateFrom = '',
  dateTo = '',
} = {}) {
  const errors = {};
  const trimmedActor = String(actorUserId || '').trim();
  const trimmedTarget = String(targetUserId || '').trim();

  if (trimmedActor && !OBJECT_ID_REGEX.test(trimmedActor)) {
    errors.actorUserId = 'Actor User ID must be a valid 24-character hex ID.';
  }
  if (trimmedTarget && !OBJECT_ID_REGEX.test(trimmedTarget)) {
    errors.targetUserId = 'Target User ID must be a valid 24-character hex ID.';
  }
  if (dateFrom && dateTo) {
    const fromTime = new Date(dateFrom).getTime();
    const toTime = new Date(dateTo).getTime();
    if (!Number.isNaN(fromTime) && !Number.isNaN(toTime) && fromTime > toTime) {
      errors.dateFrom = 'From Date cannot be later than To Date.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
