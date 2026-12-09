import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCheck,
  FileCheck2,
  FilePlus2,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import {
  listCustomerApplications,
  listCustomerNotifications,
  markCustomerNotificationRead,
} from '../../services/customerService';
import { formatDateTime, formatINR } from '../../utils/formatters';

const STATUS_BADGE_MAP = {
  new: { label: 'Enquiry Received', cls: 'bg-[#EDF6FF] text-[#1558D6]' },
  initial_review: { label: 'Initial Review', cls: 'bg-[#EDF6FF] text-[#102B68]' },
  contacted: { label: 'Contacted', cls: 'bg-[#EDF6FF] text-[#102B68]' },
  in_progress: { label: 'In Progress', cls: 'bg-amber-50 text-amber-800' },
  follow_up_required: { label: 'Follow-up Scheduled', cls: 'bg-amber-50 text-amber-800' },
  qualified: { label: 'Suitable for Assessment', cls: 'bg-[#E9F8ED] text-[#17852E]' },
  documents_requested: { label: 'Documents Requested', cls: 'bg-amber-50 text-amber-900' },
  documents_submitted: { label: 'Documents Submitted', cls: 'bg-[#EDF6FF] text-[#1558D6]' },
  documents_under_review: { label: 'Documents Under Review', cls: 'bg-[#EDF6FF] text-[#1558D6]' },
  reupload_required: { label: 'Re-upload Required', cls: 'bg-rose-50 text-[#b42318]' },
  documents_verified: { label: 'Documents Verified', cls: 'bg-[#E9F8ED] text-[#17852E]' },
  referred_to_lender: { label: 'Lender Assessment', cls: 'bg-[#EDF6FF] text-[#1558D6]' },
  converted: { label: 'Approved by Lender', cls: 'bg-[#E9F8ED] text-[#17852E]' },
  rejected: { label: 'Not Proceeding', cls: 'bg-rose-50 text-[#b42318]' },
  closed: { label: 'Closed', cls: 'bg-slate-100 text-slate-700' },
};

export default function CustomerPortalPage() {
  const { customer, logoutCustomer } = useCustomerAuth();
  const [applications, setApplications] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPortalData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [apps, notifData] = await Promise.all([
        listCustomerApplications(),
        listCustomerNotifications().catch(() => ({ notifications: [], unreadCount: 0 })),
      ]);
      setApplications(apps);
      setNotifications(notifData?.notifications || []);
      setUnreadCount(Number(notifData?.unreadCount || 0));
    } catch (err) {
      setError(err?.message || 'Unable to load your customer applications.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  async function handleMarkRead(notificationId) {
    try {
      await markCustomerNotificationRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(prev - 1, 0));
    } catch {
      // Ignore silent failure cleanly
    }
  }

  return (
    <div className="bg-[#F5F8FD] py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          {/* Customer Workspace Sidebar matching .side */}
          <aside className="sticky top-24 rounded-[18px] border border-[#E7EDF6] bg-white p-4 shadow-[0_8px_24px_rgba(25,63,125,0.045)]">
            <p className="px-2 text-xs font-extrabold uppercase tracking-wider text-[#52627E]">
              Customer Portal
            </p>
            <p className="tabular-nums mt-1 px-2 text-xs font-bold text-[#102B68]">
              +91 {customer?.mobileMasked || customer?.mobile}
            </p>

            <nav aria-label="Customer portal navigation" className="mt-4 space-y-1.5">
              <Link
                to="/customer/portal"
                className="flex items-center gap-2.5 rounded-xl border-l-[3px] border-[#1558D6] bg-[#EDF4FF] px-3 py-2.5 text-xs font-extrabold text-[#1558D6]"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                My Applications
              </Link>
              <Link
                to="/apply"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-[#102B68] hover:bg-[#F7FAFF]"
              >
                <FilePlus2 className="h-4 w-4 text-[#17852E]" aria-hidden="true" />
                Start New Enquiry
              </Link>
              <button
                type="button"
                onClick={logoutCustomer}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-[#52627E] hover:bg-rose-50 hover:text-[#b42318]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </nav>
          </aside>

          {/* Main Workspace Column */}
          <div className="min-w-0">
            {/* Header Bar */}
            <div className="mb-6 flex flex-col gap-4 rounded-[20px] border border-[#E7EDF6] bg-white p-6 shadow-[0_10px_28px_rgba(25,63,125,0.05)] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1558D6]">
                  Verified Customer Portal
                </p>
                <h1 className="mt-1 text-2xl font-extrabold text-[#102B68] sm:text-3xl">
                  My Loan Applications
                </h1>
                <p className="mt-1 text-sm text-[#52627E]">
                  Signed in via OTP for{' '}
                  <strong className="tabular-nums text-[#102B68]">
                    +91 {customer?.mobileMasked || customer?.mobile}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button to="/apply" size="md">
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  New Enquiry
                </Button>
                <Button variant="outline" size="md" onClick={loadPortalData}>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Refresh
                </Button>
              </div>
            </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-[#b42318]"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              {error}
            </span>
            <Button size="sm" variant="outline" onClick={loadPortalData}>
              Retry
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Applications List */}
          <div className="space-y-4 lg:col-span-8">
            {isLoading ? (
              <div className="space-y-4">
                <div className="h-36 animate-pulse rounded-2xl border border-[#E5EDF7] bg-white" />
                <div className="h-36 animate-pulse rounded-2xl border border-[#E5EDF7] bg-white" />
              </div>
            ) : applications.length === 0 ? (
              <div className="rounded-[22px] border border-[#E5EDF7] bg-white p-10 text-center">
                <FileCheck2
                  className="mx-auto h-10 w-10 text-[#1558D6]"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-lg font-extrabold text-[#102B68]">
                  No Loan Enquiries Yet
                </h2>
                <p className="mt-2 text-sm text-[#52627E]">
                  No personal loan applications were found linked to this verified
                  mobile number yet.
                </p>
                <div className="mt-6">
                  <Button to="/apply">
                    Start Personal Loan Enquiry
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ) : (
              applications.map((app) => {
                const badge = STATUS_BADGE_MAP[app.status] || STATUS_BADGE_MAP.new;
                return (
                  <article
                    key={app.id}
                    className="rounded-[22px] border border-[#E5EDF7] bg-white p-6 shadow-[0_6px_20px_rgba(25,63,125,0.04)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="tabular-nums text-base font-extrabold text-[#102B68]">
                            {app.referenceId}
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-extrabold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          {app.documentsActionRequired > 0 && (
                            <span className="rounded-full bg-[#FFD12F] px-3 py-1 text-xs font-extrabold text-[#102B68]">
                              {app.documentsActionRequired} document(s) pending
                              upload
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm font-bold text-[#172B4D]">
                          {app.productType} &bull; {app.purpose}
                        </p>
                        <p className="mt-1 text-xs text-[#52627E]">
                          Submitted: {formatDateTime(app.createdAt)} &bull; City:{' '}
                          {app.city}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="block text-xs text-[#52627E]">
                          Requested Amount
                        </span>
                        <strong className="tabular-nums text-xl font-extrabold text-[#1558D6]">
                          {formatINR(app.amount)}
                        </strong>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EDF7] pt-4">
                      <span className="text-xs text-[#52627E]">
                        Document requests: {app.documentRequestsCount || 0}
                      </span>
                      <Link
                        to={`/customer/applications/${encodeURIComponent(
                          app.referenceId
                        )}`}
                        className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1558D6] hover:text-[#102B68]"
                      >
                        Track Progress &amp; Document Centre
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Notifications Panel */}
          <aside className="rounded-[22px] border border-[#E5EDF7] bg-white p-6 shadow-[0_6px_20px_rgba(25,63,125,0.04)] lg:col-span-4 h-fit">
            <div className="flex items-center justify-between border-b border-[#E5EDF7] pb-3">
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#102B68]">
                <Bell className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
                Updates ({unreadCount} unread)
              </h2>
            </div>

            {notifications.length === 0 ? (
              <p className="mt-4 text-xs text-[#52627E]">
                No application notifications recorded yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {notifications.map((notif) => (
                  <li
                    key={notif.id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      notif.isRead
                        ? 'border-[#E5EDF7] bg-[#F7FAFF]'
                        : 'border-[#C9DCFF] bg-[#EDF6FF]'
                    }`}
                  >
                    <p className="font-extrabold text-[#102B68]">{notif.title}</p>
                    <p className="mt-1 leading-relaxed text-[#52627E]">
                      {notif.message}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[#52627E]">
                      <span>{formatDateTime(notif.createdAt)}</span>
                      {!notif.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(notif.id)}
                          className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#1558D6] hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark read
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
          </div>
        </div>
      </div>
    </div>
  );
}
