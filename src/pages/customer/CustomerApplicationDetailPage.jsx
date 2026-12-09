import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileUp,
  Info,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import Button from '../../components/common/Button';
import {
  completeCustomerDocumentUpload,
  computeFileSha256Hex,
  getCustomerApplicationDetail,
  getCustomerDocumentDownloadUrl,
  initCustomerDocumentUpload,
  markCustomerNotificationRead,
  readFileMagicBytesHex,
  uploadFileToSignedUrl,
} from '../../services/customerService';
import { formatDateTime, formatINR } from '../../utils/formatters';

const ALLOWED_FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
const MAX_CLIENT_BYTES = 5 * 1024 * 1024;

const REQUEST_STATUS_STYLES = {
  requested: { label: 'Requested', cls: 'bg-[#FFD12F] text-[#102B68]' },
  uploaded: { label: 'Uploaded', cls: 'bg-[#EDF6FF] text-[#1558D6]' },
  under_review: { label: 'Under Review', cls: 'bg-[#EDF6FF] text-[#1558D6]' },
  accepted: { label: 'Accepted', cls: 'bg-[#E9F8ED] text-[#17852E]' },
  reupload_required: { label: 'Re-upload Required', cls: 'bg-rose-50 text-[#b42318]' },
  rejected: { label: 'Rejected', cls: 'bg-rose-50 text-[#b42318]' },
};

export default function CustomerApplicationDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadingReqId, setUploadingReqId] = useState('');
  const [uploadFeedback, setUploadFeedback] = useState(null);

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getCustomerApplicationDetail(id);
      setDetail(data);
    } catch (err) {
      setError(err?.message || 'Unable to load application details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleFileSelected(docRequest, event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadFeedback(null);

    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setUploadFeedback({
        type: 'error',
        message: 'Only PDF, JPG, and PNG files are allowed.',
      });
      return;
    }

    if (file.size <= 0 || file.size > MAX_CLIENT_BYTES) {
      setUploadFeedback({
        type: 'error',
        message: 'Selected file must be non-empty and under 5 MB.',
      });
      return;
    }

    setUploadingReqId(docRequest.id);
    try {
      const [checksum, magicBytesHex] = await Promise.all([
        computeFileSha256Hex(file),
        readFileMagicBytesHex(file, 8),
      ]);

      const initData = await initCustomerDocumentUpload(id, {
        requestId: docRequest.id,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
        checksum,
        magicBytesHex,
      });

      await uploadFileToSignedUrl({
        uploadUrl: initData.uploadUrl,
        method: initData.method || 'PUT',
        file,
        requiredHeaders: initData.requiredHeaders || {},
      });

      await completeCustomerDocumentUpload(id, initData.documentId);
      setUploadFeedback({
        type: 'success',
        message: `${docRequest.label} uploaded cleanly and queued for admin verification.`,
      });
      await loadDetail();
    } catch (err) {
      setUploadFeedback({
        type: 'error',
        message:
          err?.message || 'Document upload failed. No insecure file was finalized.',
      });
    } finally {
      setUploadingReqId('');
    }
  }

  async function handleOpenSignedDownload(documentId) {
    setUploadFeedback(null);
    try {
      const data = await getCustomerDocumentDownloadUrl(id, documentId);
      if (data?.downloadUrl) {
        window.open(data.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setUploadFeedback({
        type: 'error',
        message: err?.message || 'Unable to prepare temporary secure download link.',
      });
    }
  }

  async function handleMarkNotificationRead(notifId) {
    try {
      await markCustomerNotificationRead(notifId);
      await loadDetail();
    } catch {
      // Non-blocking
    }
  }

  if (isLoading) {
    return (
      <div className="bg-[#F8FBFF] py-12">
        <div className="mx-auto max-w-5xl space-y-5 px-4 sm:px-6 lg:px-8">
          <div className="h-32 animate-pulse rounded-2xl border border-[#E5EDF7] bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#E5EDF7] bg-white" />
        </div>
      </div>
    );
  }

  if (error || !detail?.application) {
    return (
      <div className="bg-[#F8FBFF] py-16">
        <div className="mx-auto max-w-lg rounded-[22px] border border-rose-200 bg-white p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#b42318]" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-extrabold text-[#102B68]">
            Application Unavailable
          </h1>
          <p className="mt-2 text-sm text-[#52627E]">
            {error || 'Could not locate this application under your verified session.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button to="/customer/portal" variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              My Applications
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { application, timeline = [], documentCentre, notifications = [] } = detail;

  return (
    <div className="bg-[#F5F8FD] py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          {/* Sidebar Navigation matching .side */}
          <aside className="sticky top-24 hidden rounded-[18px] border border-[#E7EDF6] bg-white p-4 shadow-[0_8px_24px_rgba(25,63,125,0.045)] lg:block">
            <p className="px-2 text-xs font-extrabold uppercase tracking-wider text-[#52627E]">
              Application View
            </p>
            <p className="tabular-nums mt-1 px-2 text-xs font-extrabold text-[#102B68]">
              {application.referenceId}
            </p>
            <nav aria-label="Application detail navigation" className="mt-4 space-y-1.5">
              <Link
                to="/customer/portal"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-[#102B68] hover:bg-[#F7FAFF]"
              >
                <ArrowLeft className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
                My Applications
              </Link>
              <span className="flex items-center gap-2.5 rounded-xl border-l-[3px] border-[#1558D6] bg-[#EDF4FF] px-3 py-2.5 text-xs font-extrabold text-[#1558D6]">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                Status &amp; Document Centre
              </span>
            </nav>
          </aside>

          <div className="min-w-0 space-y-6">
            <div className="lg:hidden">
              <Link
                to="/customer/portal"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1558D6] hover:text-[#102B68]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to My Applications
              </Link>
            </div>

            {/* Application Top Header */}
            <section className="rounded-[20px] border border-[#E7EDF6] bg-white p-6 shadow-[0_10px_28px_rgba(25,63,125,0.05)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#1558D6]">
                {application.productType} &bull; {application.purpose}
              </p>
              <h1 className="tabular-nums mt-1 text-2xl font-extrabold text-[#102B68]">
                {application.referenceId}
              </h1>
              <p className="mt-1 text-xs text-[#52627E]">
                Submitted {formatDateTime(application.createdAt)} &bull; City:{' '}
                {application.city} ({application.pincode || '—'})
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="block text-xs text-[#52627E]">Requested Loan Amount</span>
              <strong className="tabular-nums text-2xl font-extrabold text-[#1558D6]">
                {formatINR(application.amount)}
              </strong>
              <p className="tabular-nums mt-1 text-xs text-[#52627E]">
                Masked PAN: <strong className="text-[#102B68]">{application.panMasked || '—'}</strong>
              </p>
            </div>
          </div>

          {/* Truthful CIBIL Status Note */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#C9DCFF] bg-[#EDF6FF] px-4 py-3 text-xs text-[#172B4D]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1558D6]" aria-hidden="true" />
            <span>
              <strong>Credit Bureau Status:</strong>{' '}
              {application.cibilStatus === 'REPORT_RETRIEVED' ? (
                'Authorised credit bureau check recorded.'
              ) : (
                <>
                  No live CIBIL report was fetched (
                  <code className="font-mono text-xs">
                    CIBIL_INTEGRATION_NOT_CONFIGURED
                  </code>
                  ). Your application progresses through manual review and does not
                  promise guaranteed eligibility or lender rates.
                </>
              )}
            </span>
          </div>
        </section>

        {/* Application Tracking Timeline + Summary */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-[22px] border border-[#E5EDF7] bg-white p-6 shadow-[0_6px_20px_rgba(25,63,125,0.04)] lg:col-span-7">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#102B68]">
              <Clock className="h-5 w-5 text-[#1558D6]" aria-hidden="true" />
              Application Status Timeline
            </h2>
            <p className="mt-1 text-xs text-[#52627E]">
              Live stage progression synced from our review desk. Final credit
              decisions belong exclusively to the lending partner.
            </p>

            <ol className="mt-6 space-y-3">
              {timeline.map((stage, idx) => {
                const isDone = stage.state === 'completed';
                const isCurrent = stage.state === 'current';
                return (
                  <li
                    key={stage.key}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
                      isCurrent
                        ? 'border-[#1558D6] bg-[#EDF6FF]'
                        : isDone
                          ? 'border-[#BCE6C6] bg-[#E9F8ED]'
                          : 'border-[#E5EDF7] bg-[#F7FAFF]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          isDone
                            ? 'bg-[#17852E] text-white'
                            : isCurrent
                              ? 'bg-[#1558D6] text-white'
                              : 'bg-white text-[#52627E]'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <span className="text-sm font-extrabold text-[#102B68]">
                        {stage.label}
                      </span>
                    </div>
                    <span className="text-xs font-bold capitalize text-[#52627E]">
                      {stage.state}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Customer Notifications */}
          <section className="rounded-[22px] border border-[#E5EDF7] bg-white p-6 shadow-[0_6px_20px_rgba(25,63,125,0.04)] lg:col-span-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#102B68]">
              <Bell className="h-5 w-5 text-[#1558D6]" aria-hidden="true" />
              Application Updates
            </h2>
            {notifications.length === 0 ? (
              <p className="mt-4 text-xs text-[#52627E]">
                No updates posted for this enquiry yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      n.isRead
                        ? 'border-[#E5EDF7] bg-[#F7FAFF]'
                        : 'border-[#C9DCFF] bg-[#EDF6FF]'
                    }`}
                  >
                    <p className="font-extrabold text-[#102B68]">{n.title}</p>
                    <p className="mt-1 text-[#52627E]">{n.message}</p>
                    <div className="mt-2 flex items-center justify-between text-[#52627E]">
                      <span>{formatDateTime(n.createdAt)}</span>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkNotificationRead(n.id)}
                          className="cursor-pointer font-bold text-[#1558D6] hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Post-Review Document Centre */}
        <section className="rounded-[22px] border border-[#E5EDF7] bg-white p-6 shadow-[0_8px_24px_rgba(27,67,130,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EDF7] pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#102B68]">
                <FileCheck2 className="h-5 w-5 text-[#17852E]" aria-hidden="true" />
                Secure Document Centre
              </h2>
              <p className="mt-1 text-xs text-[#52627E]">
                Only specific documents requested by an authorised MUKTIVA
                reviewer appear below. Allowed: PDF, JPG, PNG up to 5 MB.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5EDF7] bg-[#F7FAFF] px-3 py-1 text-xs font-bold text-[#102B68]">
              <Lock className="h-3.5 w-3.5 text-[#17852E]" aria-hidden="true" />
              Private Signed Access
            </span>
          </div>

          {uploadFeedback && (
            <div
              role={uploadFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                uploadFeedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-[#b42318]'
                  : 'border-[#BCE6C6] bg-[#E9F8ED] text-[#136B24]'
              }`}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{uploadFeedback.message}</span>
            </div>
          )}

          {!documentCentre?.enabled ? (
            <div className="mt-6 rounded-2xl border border-[#E5EDF7] bg-[#F7FAFF] p-6 text-center">
              <p className="text-sm font-extrabold text-[#102B68]">
                No Document Upload Requested Yet
              </p>
              <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[#52627E] sm:text-sm">
                MUKTIVA does not ask for sensitive identity or bank documents at
                the initial enquiry stage. If your application moves forward after
                review, specific upload slots will unlock here cleanly.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {!documentCentre.storageConfigured && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Storage Configuration Notice:</strong> Private S3 / R2
                    object storage is pending configuration on the backend
                    (<code>STORAGE_NOT_CONFIGURED</code>). Attempting an upload will
                    not save files to MongoDB or public storage.
                  </span>
                </div>
              )}

              {documentCentre.requests.map((reqItem) => {
                const statusBadge =
                  REQUEST_STATUS_STYLES[reqItem.status] ||
                  REQUEST_STATUS_STYLES.requested;
                const canUpload = ['requested', 'reupload_required', 'rejected'].includes(
                  reqItem.status
                );
                const isBusy = uploadingReqId === reqItem.id;

                return (
                  <div
                    key={reqItem.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[#E5EDF7] bg-[#F7FAFF] p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-[#102B68]">
                          {reqItem.label}
                        </h3>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${statusBadge.cls}`}
                        >
                          {statusBadge.label}
                        </span>
                      </div>

                      {reqItem.instructions && (
                        <p className="text-xs text-[#52627E]">
                          Instructions: {reqItem.instructions}
                        </p>
                      )}

                      {reqItem.dueDate && (
                        <p className="text-xs text-[#52627E]">
                          Due by: {formatDateTime(reqItem.dueDate)}
                        </p>
                      )}

                      {reqItem.rejectionReason && (
                        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-[#b42318]">
                          Reviewer Note: {reqItem.rejectionReason}
                        </p>
                      )}

                      {reqItem.activeDocument && (
                        <p className="text-xs text-[#52627E]">
                          Latest upload:{' '}
                          <strong className="text-[#102B68]">
                            {reqItem.activeDocument.originalFilename}
                          </strong>{' '}
                          (v{reqItem.activeDocument.version}) &bull; Scan:{' '}
                          {reqItem.activeDocument.malwareScanStatus}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                      {reqItem.activeDocument &&
                        reqItem.activeDocument.uploadStatus === 'uploaded' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleOpenSignedDownload(reqItem.activeDocument.id)
                            }
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            View Uploaded File
                          </Button>
                        )}

                      {canUpload && (
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1558D6] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#102B68]">
                          <FileUp className="h-4 w-4" aria-hidden="true" />
                          {isBusy
                            ? 'Uploading...'
                            : reqItem.activeDocument
                              ? 'Upload Replacement'
                              : 'Select & Upload'}
                          <input
                            type="file"
                            hidden
                            disabled={isBusy}
                            accept={ALLOWED_FILE_ACCEPT}
                            onChange={(e) => handleFileSelected(reqItem, e)}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
          </div>
        </div>
      </div>
    </div>
  );
}
