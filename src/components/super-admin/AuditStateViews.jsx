import { AlertCircle, ShieldAlert, Inbox, RefreshCw } from 'lucide-react';
import Button from '../common/Button';

export function AuditLoadingSkeleton({ rows = 6 }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading security records"
      className="space-y-3 p-6"
    >
      {Array.from({ length: rows }, (_, idx) => (
        <div
          key={idx}
          className="h-12 w-full animate-pulse rounded-xl bg-lf-bg"
        />
      ))}
    </div>
  );
}

export function AuditEmptyState({
  title = 'No audit records found',
  description = 'Security events matching your criteria will appear here once recorded.',
  hasActiveFilters = false,
  onClearFilters,
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lf-green-soft text-lf-green">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-bold text-lf-navy">
        {hasActiveFilters ? 'No matching records found' : title}
      </h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-lf-muted sm:text-sm">
        {hasActiveFilters
          ? 'No events matched your selected filters or date range. Adjust or reset the filters to view other entries.'
          : description}
      </p>
      {hasActiveFilters && onClearFilters && (
        <Button
          size="sm"
          variant="outline"
          onClick={onClearFilters}
          className="mt-4"
        >
          Clear All Filters
        </Button>
      )}
    </div>
  );
}

export function AuditErrorState({
  error,
  fallbackTitle = 'Unable to load security records',
  onRetry,
}) {
  const status = error?.status ?? null;
  const isUnauthorized = status === 401;
  const isForbidden = status === 403;
  const isRateLimited = status === 429;

  const heading = isUnauthorized
    ? 'Session Verification Required'
    : isForbidden
      ? 'Super Admin Access Required'
      : isRateLimited
        ? 'Request Rate Limit Reached'
        : fallbackTitle;

  const detail = isUnauthorized
    ? 'Your session has expired or could not be verified. Please sign in again via the Super Admin portal.'
    : isForbidden
      ? 'You do not have Super Admin permissions to view audit or login history records.'
      : error?.message ||
        'A network or server error prevented loading these records. Please try again.';

  const Icon = isForbidden || isUnauthorized ? ShieldAlert : AlertCircle;

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center px-6 py-14 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-[#b42318]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-bold text-lf-navy sm:text-base">
        {heading}
      </h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-lf-muted sm:text-sm">
        {detail}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        {isUnauthorized ? (
          <Button size="sm" to="/super-admin/login">
            Go to Super Admin Sign In
          </Button>
        ) : (
          onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          )
        )}
      </div>
    </div>
  );
}
