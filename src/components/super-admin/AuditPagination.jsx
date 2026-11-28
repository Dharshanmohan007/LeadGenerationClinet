import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function AuditPagination({
  pagination = { page: 1, limit: 20, total: 0, totalPages: 1 },
  onPageChange,
  onLimitChange,
  itemLabel = 'records',
}) {
  const { page = 1, limit = 20, total = 0, totalPages = 1 } = pagination;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-lf-line bg-lf-bg/60 px-4 py-3 sm:flex-row">
      <div className="flex items-center gap-2 text-xs text-lf-muted">
        <span>Rows per page:</span>
        <select
          aria-label="Rows per page"
          value={limit}
          onChange={(e) => onLimitChange?.(Number(e.target.value))}
          className="rounded-lg border border-[#d8e0e8] bg-white px-2 py-1 text-xs font-semibold text-lf-navy"
        >
          {[10, 20, 50].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span className="tabular-nums">
          &bull; {total} {itemLabel} total
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="tabular-nums text-xs font-medium text-lf-muted">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
          aria-label="Previous page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-lf-line bg-white text-lf-navy hover:bg-lf-bg disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
          aria-label="Next page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-lf-line bg-white text-lf-navy hover:bg-lf-bg disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
