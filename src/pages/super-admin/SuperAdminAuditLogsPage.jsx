import { ArrowDownUp, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';
import Button from '../../components/common/Button';
import PortalLayout from '../../components/common/PortalLayout';
import AuditPagination from '../../components/super-admin/AuditPagination';
import {
  AuditEmptyState,
  AuditErrorState,
  AuditLoadingSkeleton,
} from '../../components/super-admin/AuditStateViews';
import {
  AUDIT_CATEGORY_META,
  AUDIT_EVENT_OPTIONS,
  AUDIT_OUTCOME_META,
  formatAuditActorDisplay,
  formatAuditTimestamp,
  formatCompactId,
  formatSafeMetadataSummary,
  getActorRoleLabel,
  getAuditEventMeta,
} from '../../config/super-admin/auditConfig';
import { useAuditQueryResource } from '../../hooks/super-admin/useAuditQueryResource';
import { fetchAuditLogs } from '../../services/super-admin/auditService';
import { SUPER_ADMIN_NAV_LINKS } from './SuperAdminDashboardPage';

export function AuditLogsContent({
  fetcher = fetchAuditLogs,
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
    allowCategory: true,
    initialState,
  });

  const visibleEventOptions =
    queryState.category && queryState.category !== 'all'
      ? AUDIT_EVENT_OPTIONS.filter((opt) => opt.category === queryState.category)
      : AUDIT_EVENT_OPTIONS;

  const items = data?.items || [];
  const pagination = data?.pagination || {
    page: queryState.page,
    limit: queryState.limit,
    total: 0,
    totalPages: 1,
  };

  function handleCategoryChange(nextCategory) {
    const patch = { category: nextCategory };
    if (nextCategory !== 'all' && queryState.eventType !== 'all') {
      const selectedMeta = AUDIT_EVENT_OPTIONS.find(
        (opt) => opt.value === queryState.eventType
      );
      if (selectedMeta && selectedMeta.category !== nextCategory) {
        patch.eventType = 'all';
      }
    }
    updateParams(patch);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-lf-line bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lf-green-soft px-2.5 py-0.5 text-xs font-bold text-lf-green-dark ring-1 ring-lf-green-border">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Immutable Security Trail
          </span>
          <h1 className="mt-2 text-2xl font-bold text-lf-navy">
            Security Audit Logs
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-lf-muted sm:text-sm">
            Review persisted authentication, account governance, and access-protection events. Records contain only sanitized operational identifiers — never secrets, cookies, or customer enquiry PII.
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

      {/* Filters & Server-Side Sorting */}
      <form
        onSubmit={applyDraftFilters}
        className="space-y-4 rounded-2xl border border-lf-line bg-white p-4 shadow-2xs sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="audit-category-filter"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Category
            </label>
            <select
              id="audit-category-filter"
              value={queryState.category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-xs font-semibold text-lf-navy"
            >
              <option value="all">All Categories</option>
              <option value="auth">Authentication</option>
              <option value="account">Account Admin</option>
              <option value="security">Security Guard</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="audit-event-filter"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Event Type
            </label>
            <select
              id="audit-event-filter"
              value={queryState.eventType}
              onChange={(e) => updateParams({ eventType: e.target.value })}
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-xs font-semibold text-lf-navy"
            >
              <option value="all">All Event Types</option>
              {visibleEventOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="audit-outcome-filter"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Outcome
            </label>
            <select
              id="audit-outcome-filter"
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
              htmlFor="audit-sort-filter"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Sort by Timestamp
            </label>
            <select
              id="audit-sort-filter"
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
              htmlFor="audit-actor-id"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Actor User ID
            </label>
            <input
              id="audit-actor-id"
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
              htmlFor="audit-target-id"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Target User ID
            </label>
            <input
              id="audit-target-id"
              type="text"
              placeholder="24-char Target ObjectId"
              value={draftInputs.targetUserId}
              onChange={(e) =>
                setDraftInputs((prev) => ({ ...prev, targetUserId: e.target.value }))
              }
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] px-3 py-2 font-mono text-xs text-lf-ink"
            />
            {validationErrors.targetUserId && (
              <p className="mt-1 text-[11px] font-medium text-[#b42318]">
                {validationErrors.targetUserId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="audit-date-from"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Date From
            </label>
            <input
              id="audit-date-from"
              type="date"
              value={draftInputs.dateFrom}
              onChange={(e) => {
                const nextFrom = e.target.value;
                setDraftInputs((prev) => ({ ...prev, dateFrom: nextFrom }));
              }}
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
              htmlFor="audit-date-to"
              className="block text-[11px] font-bold uppercase tracking-wider text-lf-muted"
            >
              Date To
            </label>
            <input
              id="audit-date-to"
              type="date"
              value={draftInputs.dateTo}
              onChange={(e) => {
                const nextTo = e.target.value;
                setDraftInputs((prev) => ({ ...prev, dateTo: nextTo }));
              }}
              className="mt-1 w-full rounded-[9px] border border-[#d8e0e8] px-3 py-2 text-xs text-lf-ink"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-lf-line/70 pt-3">
          <p className="flex items-center gap-1.5 text-xs text-lf-muted">
            <Lock className="h-3.5 w-3.5 text-lf-green" aria-hidden="true" />
            Read-only audit records cannot be modified or deleted from the portal.
          </p>

          <div className="flex items-center gap-2">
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

      {/* Audit Records Table / Responsive Cards */}
      <div className="overflow-hidden rounded-2xl border border-lf-line bg-white shadow-2xs">
        {error ? (
          <AuditErrorState
            error={error}
            fallbackTitle="Unable to load audit logs"
            onRetry={loadRecords}
          />
        ) : isLoading ? (
          <AuditLoadingSkeleton rows={6} />
        ) : items.length === 0 ? (
          <AuditEmptyState
            title="No security audit events recorded yet"
            description="Security, authentication, and Super Admin governance events will appear here as portal activity occurs."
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
                    <th className="px-4 py-3.5 whitespace-nowrap">Event Type</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Category</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Actor</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Role</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Target User</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Action & Details</th>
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
                    <th className="px-4 py-3.5 whitespace-nowrap">Request ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lf-line">
                  {items.map((item) => {
                    const eventMeta = getAuditEventMeta(item.eventType);
                    const categoryMeta =
                      AUDIT_CATEGORY_META[item.category] || {
                        label: item.category || 'Unknown',
                        badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
                      };
                    const outcomeMeta =
                      AUDIT_OUTCOME_META[item.outcome] || {
                        label: item.outcome || 'Unknown',
                        badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
                      };
                    const actor = formatAuditActorDisplay(item);
                    const time = formatAuditTimestamp(item.timestamp);
                    const metaTags = formatSafeMetadataSummary(item.metadata);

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
                          <p className="mt-1 font-mono text-[11px] text-lf-muted">
                            {item.eventType}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ring-1 ${categoryMeta.badgeClass}`}
                          >
                            {categoryMeta.label}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-xs text-lf-ink">
                          <p
                            className="font-semibold"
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

                        <td className="px-4 py-3.5 font-mono text-xs text-lf-ink whitespace-nowrap">
                          {item.targetUserId ? (
                            <span title={item.targetUserId}>
                              {formatCompactId(item.targetUserId)}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-xs text-lf-ink">
                          <p className="font-semibold text-lf-navy">
                            {item.action || '—'}
                          </p>
                          {metaTags.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {metaTags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md bg-lf-bg px-1.5 py-0.5 text-[11px] text-lf-muted ring-1 ring-lf-line"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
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

                        <td className="px-4 py-3.5 font-mono text-xs text-lf-muted whitespace-nowrap">
                          {item.requestId ? (
                            <span title={item.requestId}>
                              {formatCompactId(item.requestId)}
                            </span>
                          ) : (
                            '—'
                          )}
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
                const metaTags = formatSafeMetadataSummary(item.metadata);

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

                    <p className="font-semibold text-lf-navy">
                      {item.action || item.eventType}
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-lf-muted">
                      <div>
                        <span className="font-bold text-lf-ink">Actor: </span>
                        <span title={actor.fullId || undefined}>
                          {actor.primary}
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-lf-ink">Role: </span>
                        {getActorRoleLabel(item.actorRole)}
                      </div>
                      <div>
                        <span className="font-bold text-lf-ink">Target: </span>
                        {item.targetUserId
                          ? formatCompactId(item.targetUserId)
                          : '—'}
                      </div>
                      <div>
                        <span className="font-bold text-lf-ink">Req ID: </span>
                        {item.requestId ? formatCompactId(item.requestId) : '—'}
                      </div>
                    </div>

                    {metaTags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {metaTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-lf-bg px-2 py-0.5 text-[11px] text-lf-muted ring-1 ring-lf-line"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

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

export default function SuperAdminAuditLogsPage() {
  return (
    <PortalLayout
      portalTitle="Super Admin Navigation"
      roleLabel="Super Admin"
      navLinks={SUPER_ADMIN_NAV_LINKS}
    >
      <AuditLogsContent />
    </PortalLayout>
  );
}
