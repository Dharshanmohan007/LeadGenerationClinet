import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import Button from '../../components/common/Button';
import PortalLayout from '../../components/common/PortalLayout';
import {
  AuditErrorState,
  AuditLoadingSkeleton,
} from '../../components/super-admin/AuditStateViews';
import {
  AUDIT_OUTCOME_META,
  formatAuditActorDisplay,
  formatAuditTimestamp,
  getAuditEventMeta,
} from '../../config/super-admin/auditConfig';
import { useAuth } from '../../hooks/useAuth';
import { fetchSecurityOverview } from '../../services/super-admin/auditService';

export const SUPER_ADMIN_NAV_LINKS = [
  { label: 'Dashboard', to: '/super-admin/dashboard' },
  { label: 'Audit Logs', to: '/super-admin/audit-logs' },
  { label: 'Login History', to: '/super-admin/login-history' },
  { label: 'All Enquiries', to: '/super-admin/enquiries' },
  { label: 'DSA / Admins', to: '/super-admin/admins' },
  { label: 'Profile', to: '/super-admin/profile' },
];

export function SuperAdminDashboardContent({
  fetcher = fetchSecurityOverview,
  initialState = null,
}) {
  const { user } = useAuth();
  const [overview, setOverview] = useState(initialState?.data ?? null);
  const [isLoading, setIsLoading] = useState(
    initialState?.isLoading !== undefined
      ? initialState.isLoading
      : !initialState?.data && !initialState?.error
  );
  const [error, setError] = useState(initialState?.error ?? null);
  const abortRef = useRef(null);

  const loadOverview = useCallback(async () => {
    if (initialState) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcher({ signal: controller.signal });
      setOverview(result);
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
        return;
      }
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [fetcher, initialState]);

  useEffect(() => {
    loadOverview();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadOverview]);

  const totals = overview?.totals;
  const recentAuditLogs = overview?.recentAuditLogs || [];
  const recentLoginHistory = overview?.recentLoginHistory || [];

  const summaryCards = [
    {
      label: 'Total Recorded Audit Events',
      value: totals?.auditEvents ?? '—',
      helper: 'Server total across auth, account, and security logs',
      to: '/super-admin/audit-logs',
      icon: Activity,
    },
    {
      label: 'Login & Session Events',
      value: totals?.loginHistoryEvents ?? '—',
      helper: 'Sign-ins, failures, logouts, expired, and revoked sessions',
      to: '/super-admin/login-history',
      icon: KeyRound,
    },
    {
      label: 'Security Guard Blocks',
      value: totals?.securityGuardEvents ?? '—',
      helper: 'Unauthorized access, RBAC blocks, and CSRF rejections',
      to: '/super-admin/audit-logs?category=security',
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-lf-line bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lf-green-soft px-2.5 py-0.5 text-xs font-bold text-lf-green-dark ring-1 ring-lf-green-border">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Company Administration
          </span>
          <h1 className="mt-2 text-2xl font-bold text-lf-navy">
            Super Admin Dashboard
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-lf-muted sm:text-sm">
            Welcome{user?.name ? `, ${user.name}` : ''}. Monitor security events, session activity, and governance controls across MUKTIVA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadOverview}
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </Button>
          <Button size="sm" to="/super-admin/audit-logs">
            Open Audit Logs
          </Button>
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-lf-line bg-white shadow-2xs">
          <AuditErrorState
            error={error}
            fallbackTitle="Unable to load security overview"
            onRetry={loadOverview}
          />
        </div>
      ) : (
        <>
          {/* Accurate Server-Total Security Summary Cards */}
          <section
            aria-label="Security activity summary"
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            {summaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group rounded-2xl border border-lf-line bg-white p-5 shadow-2xs transition-colors hover:border-lf-green-border hover:bg-lf-bg/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-lf-muted">
                      {card.label}
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 tabular-nums text-3xl font-extrabold text-lf-navy">
                    {isLoading ? '...' : card.value}
                  </p>
                  <p className="mt-1.5 flex items-center justify-between gap-2 text-xs text-lf-muted">
                    <span>{card.helper}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-lf-navy transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </p>
                </Link>
              );
            })}
          </section>

          {/* Recent Security Activity Panels */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Latest Audit Events */}
            <div className="overflow-hidden rounded-2xl border border-lf-line bg-white shadow-2xs">
              <div className="flex items-center justify-between border-b border-lf-line px-5 py-4">
                <div>
                  <h2 className="text-sm font-bold text-lf-navy">
                    Recent Audit Events
                  </h2>
                  <p className="text-xs text-lf-muted">
                    Latest 5 sanitized security &amp; admin records
                  </p>
                </div>
                <Link
                  to="/super-admin/audit-logs"
                  className="text-xs font-bold text-lf-green-dark hover:underline"
                >
                  View all
                </Link>
              </div>

              {isLoading ? (
                <AuditLoadingSkeleton rows={4} />
              ) : recentAuditLogs.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-lf-muted">
                  No audit events recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-lf-line">
                  {recentAuditLogs.map((item) => {
                    const eventMeta = getAuditEventMeta(item.eventType);
                    const outcomeMeta =
                      AUDIT_OUTCOME_META[item.outcome] || AUDIT_OUTCOME_META.failure;
                    const actor = formatAuditActorDisplay(item);
                    const time = formatAuditTimestamp(item.timestamp);

                    return (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 px-5 py-3.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${eventMeta.badgeClass}`}
                            >
                              {eventMeta.label}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${outcomeMeta.badgeClass}`}
                            >
                              {outcomeMeta.label}
                            </span>
                          </div>
                          <p className="mt-1 truncate font-medium text-lf-ink">
                            {actor.primary}
                          </p>
                        </div>
                        <span className="shrink-0 tabular-nums text-[11px] text-lf-muted">
                          {time.relative}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Latest Login History */}
            <div className="overflow-hidden rounded-2xl border border-lf-line bg-white shadow-2xs">
              <div className="flex items-center justify-between border-b border-lf-line px-5 py-4">
                <div>
                  <h2 className="text-sm font-bold text-lf-navy">
                    Recent Login &amp; Session Activity
                  </h2>
                  <p className="text-xs text-lf-muted">
                    Latest 5 authentication lifecycle records
                  </p>
                </div>
                <Link
                  to="/super-admin/login-history"
                  className="text-xs font-bold text-lf-green-dark hover:underline"
                >
                  View history
                </Link>
              </div>

              {isLoading ? (
                <AuditLoadingSkeleton rows={4} />
              ) : recentLoginHistory.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-lf-muted">
                  No session events recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-lf-line">
                  {recentLoginHistory.map((item) => {
                    const eventMeta = getAuditEventMeta(item.eventType);
                    const outcomeMeta =
                      AUDIT_OUTCOME_META[item.outcome] || AUDIT_OUTCOME_META.failure;
                    const actor = formatAuditActorDisplay(item);
                    const time = formatAuditTimestamp(item.timestamp);

                    return (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 px-5 py-3.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${eventMeta.badgeClass}`}
                            >
                              {eventMeta.label}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${outcomeMeta.badgeClass}`}
                            >
                              {outcomeMeta.label}
                            </span>
                          </div>
                          <p className="mt-1 truncate font-medium text-lf-ink">
                            {actor.primary}
                          </p>
                        </div>
                        <span className="shrink-0 tabular-nums text-[11px] text-lf-muted">
                          {time.formatted}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function SuperAdminDashboardPage() {
  return (
    <PortalLayout
      portalTitle="Super Admin Navigation"
      roleLabel="Super Admin"
      navLinks={SUPER_ADMIN_NAV_LINKS}
    >
      <SuperAdminDashboardContent />
    </PortalLayout>
  );
}
