import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCheck2,
  FilePlus,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  createAdminDocumentRequest,
  getAdminDocumentDownloadUrl,
  listAdminDocumentRequests,
  reviewAdminDocumentRequest,
} from '../../../services/dsa/dsaService';
import { formatDateTime } from '../../../utils/formatters';
import Button from '../../common/Button';

const ADMIN_DOCUMENT_TYPE_OPTIONS = [
  { value: 'pan_card', label: 'PAN Document' },
  {
    value: 'identity_address_proof',
    label: 'Identity / Address Proof (Masked Recommended)',
  },
  { value: 'salary_slips', label: 'Recent Salary Slips' },
  { value: 'bank_statements', label: 'Bank Statements' },
  { value: 'employment_proof', label: 'Employment Proof' },
  { value: 'business_proof', label: 'Business Proof' },
  { value: 'other_supporting', label: 'Other Supporting Document' },
];

export default function DocumentReviewPanel({
  enquiryId,
  enquirySource = '',
  onStatusUpdated,
}) {
  const [requests, setRequests] = useState([]);
  const [storageConfigured, setStorageConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [newDocType, setNewDocType] = useState('salary_slips');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  const [reviewReasons, setReviewReasons] = useState({});
  const [activeReviewId, setActiveReviewId] = useState('');

  const loadDocuments = useCallback(async () => {
    if (!enquiryId) return;
    setIsLoading(true);
    setError('');
    try {
      const data = await listAdminDocumentRequests(enquiryId, enquirySource);
      setRequests(data?.requests || []);
      setStorageConfigured(Boolean(data?.storageConfigured));
    } catch (err) {
      setError(err?.message || 'Unable to load requested documents.');
    } finally {
      setIsLoading(false);
    }
  }, [enquiryId, enquirySource]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  async function handleRequestDocument(event) {
    event.preventDefault();
    if (isSubmittingRequest) return;
    setIsSubmittingRequest(true);
    setFeedback(null);

    try {
      const data = await createAdminDocumentRequest(
        enquiryId,
        {
          documentType: newDocType,
          instructions: instructions.trim(),
          ...(dueDate ? { dueDate } : {}),
        },
        enquirySource
      );
      setInstructions('');
      setDueDate('');
      setFeedback({
        type: 'success',
        message: 'Document request unlocked in customer Document Centre.',
      });
      if (data?.enquiryStatus) {
        onStatusUpdated?.(data.enquiryStatus);
      }
      await loadDocuments();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to create document request.',
      });
    } finally {
      setIsSubmittingRequest(false);
    }
  }

  async function handleReviewAction(requestId, action) {
    const reason = String(reviewReasons[requestId] || '').trim();
    if (action !== 'accept' && reason.length < 5) {
      setFeedback({
        type: 'error',
        message:
          'Please enter a clear reason (at least 5 characters) before rejecting or requesting a re-upload.',
      });
      return;
    }

    setActiveReviewId(requestId);
    setFeedback(null);
    try {
      const data = await reviewAdminDocumentRequest(
        enquiryId,
        requestId,
        { action, rejectionReason: action === 'accept' ? '' : reason },
        enquirySource
      );
      setFeedback({
        type: 'success',
        message: `Document review recorded (${action.replace('_', ' ')}).`,
      });
      if (data?.enquiryStatus) {
        onStatusUpdated?.(data.enquiryStatus);
      }
      await loadDocuments();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to save review decision.',
      });
    } finally {
      setActiveReviewId('');
    }
  }

  async function handleSignedDownload(documentId) {
    setFeedback(null);
    try {
      const data = await getAdminDocumentDownloadUrl(
        enquiryId,
        documentId,
        enquirySource
      );
      if (data?.downloadUrl) {
        window.open(data.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to generate signed inspection URL.',
      });
    }
  }

  return (
    <section className="rounded-2xl border border-lf-line bg-white p-6 shadow-2xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lf-line pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-lf-navy">
            <FileCheck2 className="h-5 w-5 text-lf-green" aria-hidden="true" />
            Post-Review Document Requests &amp; Verification
          </h3>
          <p className="mt-1 text-xs text-lf-muted">
            Only requested document types become uploadable in the customer
            Document Centre. Never request banking OTPs, PINs, or passwords.
          </p>
        </div>
        {!storageConfigured && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Private Storage Pending Setup
          </span>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-[#b42318]'
              : 'border-lf-green-border bg-lf-green-tint text-lf-green-dark'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Request New Document Form */}
      <form
        onSubmit={handleRequestDocument}
        className="grid gap-4 rounded-xl border border-lf-line bg-lf-bg p-4 sm:grid-cols-12"
      >
        <div className="sm:col-span-4">
          <label
            htmlFor="admin-doc-type"
            className="block text-xs font-bold text-[#34475d]"
          >
            Document Type
          </label>
          <select
            id="admin-doc-type"
            value={newDocType}
            onChange={(e) => setNewDocType(e.target.value)}
            className="mt-1.5 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-sm text-lf-ink"
          >
            {ADMIN_DOCUMENT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label
            htmlFor="admin-doc-instructions"
            className="block text-xs font-bold text-[#34475d]"
          >
            Customer Instructions
          </label>
          <input
            id="admin-doc-instructions"
            type="text"
            placeholder="e.g., Last 3 months salaried payslips (clear PDF)"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="mt-1.5 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-sm text-lf-ink"
          />
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor="admin-doc-due"
            className="block text-xs font-bold text-[#34475d]"
          >
            Due Date (optional)
          </label>
          <input
            id="admin-doc-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="mt-1.5 w-full rounded-[9px] border border-[#d8e0e8] bg-white px-3 py-2 text-sm text-lf-ink"
          />
        </div>

        <div className="flex justify-end sm:col-span-12">
          <Button
            type="submit"
            size="sm"
            variant="blue"
            isLoading={isSubmittingRequest}
            disabled={isSubmittingRequest}
          >
            <FilePlus className="h-4 w-4" aria-hidden="true" />
            {isSubmittingRequest ? 'Enabling Request...' : 'Request Document'}
          </Button>
        </div>
      </form>

      {/* Existing Document Requests */}
      {isLoading ? (
        <div className="h-24 animate-pulse rounded-xl border border-lf-line bg-lf-bg" />
      ) : error ? (
        <p className="text-sm text-[#b42318]">{error}</p>
      ) : requests.length === 0 ? (
        <p className="rounded-xl border border-lf-line bg-lf-bg px-4 py-6 text-center text-xs text-lf-muted">
          No documents have been requested for this enquiry yet.
        </p>
      ) : (
        <div className="space-y-4">
          {requests.map((reqItem) => {
            const activeDoc = reqItem.activeDocument;
            const isBusy = activeReviewId === reqItem.id;

            return (
              <div
                key={reqItem.id}
                className="rounded-xl border border-lf-line bg-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-lf-navy">
                        {reqItem.label}
                      </span>
                      <span className="rounded-full bg-[#EDF6FF] px-2.5 py-0.5 text-xs font-bold text-[#1558D6]">
                        {reqItem.status.replace('_', ' ')}
                      </span>
                    </div>
                    {reqItem.instructions && (
                      <p className="mt-1 text-xs text-lf-muted">
                        Instructions: {reqItem.instructions}
                      </p>
                    )}
                    {reqItem.rejectionReason && (
                      <p className="mt-1 text-xs font-semibold text-[#b42318]">
                        Last rejection reason: {reqItem.rejectionReason}
                      </p>
                    )}
                  </div>

                  {activeDoc && activeDoc.uploadStatus === 'uploaded' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleSignedDownload(activeDoc.id)}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download v{activeDoc.version}
                    </Button>
                  )}
                </div>

                {activeDoc ? (
                  <div className="rounded-lg border border-lf-line bg-lf-bg px-3.5 py-2.5 text-xs text-lf-muted">
                    <span className="font-bold text-lf-navy">
                      {activeDoc.originalFilename}
                    </span>{' '}
                    &bull; {Math.round((activeDoc.size || 0) / 1024)} KB &bull;{' '}
                    {activeDoc.mimeType} &bull; Signature:{' '}
                    {activeDoc.signatureVerified ? 'Verified' : 'Unverified'} &bull;
                    Malware scan: <strong>{activeDoc.malwareScanStatus}</strong>{' '}
                    &bull; Uploaded {formatDateTime(activeDoc.uploadedAt)}
                  </div>
                ) : (
                  <p className="text-xs text-lf-muted">
                    Awaiting customer file upload in Document Centre.
                  </p>
                )}

                {activeDoc && activeDoc.uploadStatus === 'uploaded' && (
                  <div className="flex flex-col gap-2.5 border-t border-lf-line pt-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      placeholder="Rejection / re-upload reason (min 5 chars if rejecting)"
                      value={reviewReasons[reqItem.id] || ''}
                      onChange={(e) =>
                        setReviewReasons((prev) => ({
                          ...prev,
                          [reqItem.id]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-[9px] border border-[#d8e0e8] px-3 py-1.5 text-xs text-lf-ink"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleReviewAction(reqItem.id, 'accept')}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Accept
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() =>
                          handleReviewAction(reqItem.id, 'reupload_required')
                        }
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Re-upload
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={isBusy}
                        onClick={() => handleReviewAction(reqItem.id, 'reject')}
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
