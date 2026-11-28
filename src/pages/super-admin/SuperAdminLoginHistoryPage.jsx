import {
  ArrowDownUp,
  Info,
  KeyRound,
  RefreshCw,
  X,
} from 'lucide-react';
import Button from '../../components/common/Button';
import PortalLayout from '../../components/common/PortalLayout';
import AuditPagination from '../../components/super-admin/AuditPagination';
import {
  AuditEmptyState,
  AuditErrorState,
  AuditLoadingSkeleton,
} from '../../components/super-admin/AuditStateViews';
import {
  AUDIT_OUTCOME_META,
  formatAuditActorDisplay,
  formatAuditTimestamp,
  formatUserAgentSummary,
  getActorRoleLabel,
  getAuditEventMeta,
  LOGIN_HISTORY_EVENT_OPTIONS,
} from '../../config/super-admin/auditConfig';
import { useAuditQueryResource } from '../../hooks/super-admin/useAuditQueryResource';
import { fetchLoginHistory } from '../../services/super-admin/auditService';
import { SUPER_ADMIN_NAV_LINKS } from './SuperAdminDashboardPage';

export function LoginHistoryContent({
  fetcher = fetchLoginHistory,
  initialState = null,
}) {
  const {
    queryState,
    draftInputs,
    setDraftInputs,
    validationErrors,
    data,
    isLoading,
    error,
    hasActiveFilters,
    loadRecords,
    updateParams,
    applyDraftFilters,
    clearAllFilters,
  } = useAuditQueryResource({
    fetcher,
    allowCategory: false,
    initialState,
  });

  const items = data?.items || [];
  const pagination = data?.pagination || {
    page: queryState.page,
    limit: queryState.limit,
    total: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-lf-line bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lf-green-soft px-2.5 py-0.5 text-xs font-bold text-lf-green-dark ring-1 ring-lf-green-border">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Authentication Lifecycle
          </span>
          <h1 className="mt-2 text-2xl font-bold text-lf-navy">
            Login &amp; Session History
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-lf-muted sm:text-sm">
            Track portal sign-ins, rejected attempts, logouts, expired sessions, and revoked sessions across DSA and Super Admin accounts.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadRecords}
          disabled={isLoading}
          className="shrink-0 self-start sm:self-center"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {/* Privacy Notice Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-lf-green-border bg-lf-green-tint px-4 py-3 text-xs text-lf-navy">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-lf-green-dark"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <strong className="font-bold">Privacy notice:</strong> Failed login attempts do not store or expose submitted email addresses. Entries without an actor ID represent unrecognized or unauthenticated attempts.
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={applyDraftFilters}
        className="space-y-4 rounded-2xl border border-lf-line bg-white p-4 shadow-2xs sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="login-event-filter"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Session Event
            </label>
            <select
              id="login-event-filter"
              value={queryState.eventType}
              onChange={(e) => updateParams({ eventType: e.target.value })}
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-xs font-semibold text-lf-navy"
            >
              <option value="all">All Login &amp; Session Events</option>
              {LOGIN_HISTORY_EVENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="login-outcome-filter"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Outcome
            </label>
            <select
              id="login-outcome-filter"
              value={queryState.outcome}
              onChange={(e) => updateParams({ outcome: e.target.value })}
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-xs font-semibold text-lf-navy"
            >
              <option value="all">All Outcomes</option>
              <option value="success">Success</option>
              <option value="failure">Failure</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="login-actor-id"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              User / Actor ID
            </label>
            <input
              id="login-actor-id"
              type="text"
              placeholder="24-char User ObjectId"
              value={draftInputs.actorUserId}
              onChange={(e) =>
                setDraftInputs((prev) => ({ ...prev, actorUserId: e.target.value }))
              }
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] px-3 py-2 font-mono text-xs text-lf-ink"
            />
            {validationErrors.actorUserId && (
              <p className="mt-1 text-[11px] font-medium text-[#b42318]">
                {validationErrors.actorUserId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-sort-filter"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Sort by Timestamp
            </label>
            <select
              id="login-sort-filter"
              value={queryState.sortOrder}
              onChange={(e) => updateParams({ sortOrder: e.target.value })}
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-xs font-semibold text-lf-navy"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="login-date-from"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Date From
            </label>
            <input
              id="login-date-from"
              type="date"
              value={draftInputs.dateFrom}
              onChange={(e) =>
                setDraftInputs((prev) => ({ ...prev, dateFrom: e.target.value }))
              }
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] px-3 py-2 text-xs text-lf-ink"
            />
            {validationErrors.dateFrom && (
              <p className="mt-1 text-[11px] font-medium text-[#b42318]">
                {validationErrors.dateFrom}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-date-to"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Date To
            </label>
            <input
              id="login-date-to"
              type="date"
              value={draftInputs.dateTo}
              onChange={(e) =>
                setDraftInputs((prev) => ({ ...prev, dateTo: e.target.value }))
              }
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] px-3 py-2 text-xs text-lf-ink"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearAllFilters}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            )}
            <Button type="submit" size="sm" variant="secondary">
              Apply Filters
            </Button>
          </div>
        </div>
      </form>

      {/* Table / Responsive Cards */}
      <div className="overflow-hidden rounded-2xl border border-lf-line bg-white shadow-2xs">
        {error ? (
          <AuditErrorState
            error={error}
            fallbackTitle="Unable to load login history"
            onRetry={loadRecords}
          />
        ) : isLoading ? (
          <AuditLoadingSkeleton rows={6} />
        ) : items.length === 0 ? (
          <AuditEmptyState
            title="No login or session activity yet"
            description="Sign-in attempts, logouts, expired sessions, and revoked sessions will appear here as portal users authenticate."
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearAllFilters}
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-lf-line bg-lf-bg text-xs font-bold uppercase tracking-wider text-lf-muted">
                  <tr>
                    <th className="px-4 py-3.5 whitespace-nowrap">Session Event</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">User / Actor</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Role</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Outcome</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          updateParams({
                            sortOrder:
                              queryState.sortOrder === 'desc' ? 'asc' : 'desc',
                          })
                        }
                        className="inline-flex items-center gap-1 hover:text-lf-navy cursor-pointer"
                      >
                        Timestamp
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5 whitespace-nowrap">IP Address</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Client / User-Agent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lf-line">
                  {items.map((item) => {
                    const eventMeta = getAuditEventMeta(item.eventType);
                    const outcomeMeta =
                      AUDIT_OUTCOME_META[item.outcome] || AUDIT_OUTCOME_META.failure;
                    const actor = formatAuditActorDisplay(item);
                    const time = formatAuditTimestamp(item.timestamp);
                    const ua = formatUserAgentSummary(item.userAgent);

                    return (
                      <tr
                        key={item.id}
                        className="align-top transition-colors hover:bg-[#f4f7fa]"
                      >
                        <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-bold ring-1 ${eventMeta.badgeClass}`}
                          >
                            {eventMeta.label}
                          </span>
                          <p className="mt-1 text-[11px] text-lf-muted">
                            {eventMeta.description}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 text-xs text-lf-ink">
                          <p
                            className="font-semibold text-lf-navy"
                            title={actor.fullId || undefined}
                          >
                            {actor.primary}
                          </p>
                          {actor.secondary && (
                            <p className="mt-0.5 text-[11px] text-lf-muted">
                              {actor.secondary}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-xs text-lf-navy whitespace-nowrap">
                          {getActorRoleLabel(item.actorRole)}
                        </td>

                        <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-bold ring-1 ${outcomeMeta.badgeClass}`}
                          >
                            {outcomeMeta.label}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                          <p className="tabular-nums font-semibold text-lf-navy">
                            {time.formatted}
                          </p>
                          <p className="mt-0.5 text-[11px] text-lf-muted">
                            {time.relative}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-xs text-lf-ink whitespace-nowrap">
                          {item.ipAddress || '—'}
                        </td>

                        <td className="px-4 py-3.5 text-xs text-lf-muted whitespace-nowrap">
                          <span title={ua.title || undefined}>{ua.summary}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="divide-y divide-lf-line md:hidden">
              {items.map((item) => {
                const eventMeta = getAuditEventMeta(item.eventType);
                const outcomeMeta =
                  AUDIT_OUTCOME_META[item.outcome] || AUDIT_OUTCOME_META.failure;
                const actor = formatAuditActorDisplay(item);
                const time = formatAuditTimestamp(item.timestamp);
                const ua = formatUserAgentSummary(item.userAgent);

                return (
                  <div key={item.id} className="space-y-2.5 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-bold ring-1 ${eventMeta.badgeClass}`}
                      >
                        {eventMeta.label}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-bold ring-1 ${outcomeMeta.badgeClass}`}
                      >
                        {outcomeMeta.label}
                      </span>
                    </div>

                    <p
                      className="font-semibold text-lf-navy"
                      title={actor.fullId || undefined}
                    >
                      {actor.primary}
                    </p>
                    {actor.secondary && (
                      <p className="text-[11px] text-lf-muted">
                        {actor.secondary}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-lf-muted">
                      <div>
                        <span className="font-bold text-lf-ink">Role: </span>
                        {getActorRoleLabel(item.actorRole)}
                      </div>
                      <div>
                        <span className="font-bold text-lf-ink">IP: </span>
                        {item.ipAddress || '—'}
                      </div>
                      <div className="col-span-2">
                        <span className="font-bold text-lf-ink">Client: </span>
                        {ua.summary}
                      </div>
                    </div>

                    <p className="tabular-nums text-[11px] text-lf-muted">
                      {time.formatted} ({time.relative})
                    </p>
                  </div>
                );
              })}
            </div>

            <AuditPagination
              pagination={pagination}
              itemLabel="events"
              onPageChange={(nextPage) =>
                updateParams({ page: nextPage }, { resetPage: false })
              }
              onLimitChange={(nextLimit) => updateParams({ limit: nextLimit })}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default function SuperAdminLoginHistoryPage() {
  return (
    <PortalLayout
      portalTitle="Super Admin Navigation"
      roleLabel="Super Admin"
      navLinks={SUPER_ADMIN_NAV_LINKS}
    >
      <LoginHistoryContent />
    </PortalLayout>
  );
}
