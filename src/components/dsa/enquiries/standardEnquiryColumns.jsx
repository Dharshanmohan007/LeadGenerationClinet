import { ENQUIRY_STATUS_OPTIONS } from '../../../config/dsa/enquiryConfig';
import { formatINR } from '../../../utils/formatters';
import { EnquirySourceBadge, EnquiryStatusBadge } from './EnquiryStatusBadge';

/**
 * Builds the standardized DSA enquiry table columns matching the required
 * 11-column layout across Website, CIBIL, Bank Rejected, Manual, and Deleted
 * enquiry modules (with Actions appended pinned-right by EnquiryTableModule):
 * Customer Name | Status | Mobile | City | Monthly Income | Company / Business |
 * Loan Amount | Employment | Purpose | Submitted Date | Actions
 */
export function buildStandardEnquiryColumns({
  readOnlyStatus = false,
  showOriginalSourceBadge = false,
} = {}) {
  return [
    {
      key: 'name',
      label: 'Customer Name',
      sortKey: 'name',
      render: (item) => (
        <div className="min-w-[140px]">
          <span className="block font-semibold text-lf-ink">{item.name}</span>
          {showOriginalSourceBadge && item.originalSource && (
            <div className="mt-1">
              <EnquirySourceBadge source={item.originalSource} />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortKey: 'status',
      render: (item, onQuickStatusChange) =>
        readOnlyStatus ? (
          <EnquiryStatusBadge status={item.status} />
        ) : (
          <select
            aria-label={`Update status for ${item.referenceId}`}
            value={item.status}
            onChange={(e) => onQuickStatusChange(item, e.target.value)}
            className="rounded-lg border border-lf-line bg-white px-2 py-1 text-xs font-bold text-lf-navy focus:border-lf-green focus:outline-none cursor-pointer"
          >
            {ENQUIRY_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ),
    },
    {
      key: 'mobile',
      label: 'Mobile',
      render: (item) => <span className="tabular-nums">{item.mobile || '—'}</span>,
    },
    {
      key: 'city',
      label: 'City',
      render: (item) => item.city || '—',
    },
    {
      key: 'income',
      label: 'Monthly Income',
      sortKey: 'income',
      render: (item) =>
        item.income !== null && item.income !== undefined ? (
          <span className="tabular-nums font-medium">
            {formatINR(item.income)}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'company',
      label: 'Company / Business',
      render: (item) => item.company || '—',
    },
    {
      key: 'amount',
      label: 'Loan Amount',
      sortKey: 'amount',
      render: (item) => (
        <span className="tabular-nums font-bold text-lf-navy">
          {formatINR(item.amount)}
        </span>
      ),
    },
    {
      key: 'employment',
      label: 'Employment',
      render: (item) => item.employment || '—',
    },
    {
      key: 'purpose',
      label: 'Purpose',
      render: (item) => item.purpose || '—',
    },
    {
      key: 'createdAt',
      label: 'Submitted Date',
      sortKey: 'createdAt',
      render: (item) => {
        const dateVal =
          item.originalCreatedAt || item.enquiryDate || item.createdAt;
        if (!dateVal) return '—';
        return new Date(dateVal).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      },
    },
  ];
}
