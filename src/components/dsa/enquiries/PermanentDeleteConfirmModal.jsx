import { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import Button from '../../common/Button';

/**
 * Confirmation dialog shown before permanently deleting a record from the
 * Deleted Enquiries module.
 */
export default function PermanentDeleteConfirmModal({
  enquiry,
  isDeleting = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDeleting, onCancel]);

  if (!enquiry) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="permanent-delete-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-lf-navy/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-lf-line bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-lf-line px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#b42318]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="permanent-delete-dialog-title"
                className="text-base font-bold text-lf-navy"
              >
                Delete Enquiry Permanently?
              </h2>
              <p className="text-xs text-lf-muted">
                This action cannot be undone.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 text-lf-muted hover:bg-lf-bg hover:text-lf-navy cursor-pointer disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 px-6 py-5 text-sm text-[#40536a]">
          <p>
            Are you sure you want to permanently delete this enquiry record?
            Once deleted, it will be removed permanently and cannot be
            recovered.
          </p>
          <div className="rounded-xl border border-lf-line bg-lf-bg px-4 py-3 text-xs">
            <p className="font-bold text-lf-navy">{enquiry.name}</p>
            <p className="tabular-nums mt-0.5 text-lf-muted">
              {enquiry.referenceId} &bull; {enquiry.mobile}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-lf-line bg-lf-bg/60 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={isDeleting}
            disabled={isDeleting}
            onClick={onConfirm}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {isDeleting ? 'Deleting...' : 'OK, Delete Permanently'}
          </Button>
        </div>
      </div>
    </div>
  );
}
