import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Shield, SlidersHorizontal, X } from 'lucide-react';
import { usePrivacyConsent } from '../../context/PrivacyConsentContext';
import Button from './Button';

const MODAL_FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function formatTimestampLabel(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function isPortalAdminPath(pathname = '/') {
  return (
    pathname === '/dsa' ||
    pathname.startsWith('/dsa/') ||
    pathname === '/super-admin' ||
    pathname.startsWith('/super-admin/')
  );
}

/**
 * Returns keyboard-focusable elements inside the Preferences dialog container.
 */
export function getModalFocusableElements(container) {
  if (!container || typeof container.querySelectorAll !== 'function') {
    return [];
  }
  return Array.from(container.querySelectorAll(MODAL_FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.disabled &&
      element.getAttribute?.('aria-hidden') !== 'true' &&
      !element.hasAttribute?.('disabled')
  );
}

/**
 * Handles Escape dismissal and Tab / Shift+Tab focus trapping inside the modal.
 */
export function handlePreferencesModalKeyDown(
  event,
  { container, activeElement, onClose } = {}
) {
  if (!event) return false;

  if (event.key === 'Escape') {
    event.preventDefault?.();
    onClose?.();
    return true;
  }

  if (event.key !== 'Tab' || !container) {
    return false;
  }

  const focusable = getModalFocusableElements(container);
  if (focusable.length === 0) {
    event.preventDefault?.();
    container.focus?.();
    return true;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const current =
    activeElement !== undefined
      ? activeElement
      : typeof document !== 'undefined'
        ? document.activeElement
        : null;
  const isInside =
    typeof container.contains === 'function' ? container.contains(current) : true;

  if (event.shiftKey) {
    if (current === first || !isInside) {
      event.preventDefault?.();
      last.focus?.();
      return true;
    }
  } else if (current === last || !isInside) {
    event.preventDefault?.();
    first.focus?.();
    return true;
  }

  return false;
}

/**
 * Synchronizes keyboard focus when the Preferences dialog opens and closes:
 * - On open: captures the current trigger element and moves focus into the dialog.
 * - On close: restores focus to the trigger if still connected (or banner trigger fallback).
 */
export function syncPreferencesDialogFocus({
  isOpen,
  wasOpen,
  previousFocusRef,
  modalContainer,
  initialFocusEl,
  bannerFallbackEl,
  preferBannerFallback = false,
  doc = typeof document !== 'undefined' ? document : null,
}) {
  if (isOpen && !wasOpen) {
    if (
      previousFocusRef &&
      doc?.activeElement &&
      doc.activeElement !== doc.body &&
      !modalContainer?.contains?.(doc.activeElement)
    ) {
      previousFocusRef.current = doc.activeElement;
    }

    const focusTarget = initialFocusEl || getModalFocusableElements(modalContainer)[0] || modalContainer;
    focusTarget?.focus?.();
    return 'opened';
  }

  if (!isOpen && wasOpen) {
    const savedTrigger = previousFocusRef?.current || null;
    if (previousFocusRef) {
      previousFocusRef.current = null;
    }

    const canFocusSaved =
      Boolean(savedTrigger) &&
      (typeof savedTrigger.isConnected !== 'boolean' || savedTrigger.isConnected) &&
      (!doc?.contains || doc.contains(savedTrigger));

    if (canFocusSaved && typeof savedTrigger.focus === 'function') {
      savedTrigger.focus();
      return 'restored_trigger';
    }

    if (preferBannerFallback && typeof bannerFallbackEl?.focus === 'function') {
      bannerFallbackEl.focus();
      return 'restored_banner';
    }

    return 'closed_no_target';
  }

  return 'noop';
}

export default function AdvertisingConsentManager() {
  const { pathname } = useLocation();
  const {
    hasLoaded,
    decision,
    updatedAt,
    policyVersion,
    isAccepted,
    isWithdrawn,
    isPreferencesOpen,
    acceptAdvertisingCookies,
    rejectAdvertisingCookies,
    withdrawAdvertisingConsent,
    analyticsEnabled,
    setAnalyticsEnabled,
    openPreferences,
    closePreferences,
  } = usePrivacyConsent();

  const [draftOverride, setDraftOverride] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const modalDialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const bannerManageButtonRef = useRef(null);
  const previousFocusRef = useRef(null);
  const openedFromBannerRef = useRef(false);
  const wasPreferencesOpenRef = useRef(false);

  const isPortalRoute = isPortalAdminPath(pathname);
  const dialogVisible = !isPortalRoute && isPreferencesOpen;
  // Derive switch state directly from saved acceptance unless user toggles it locally
  // (never preselected true when decision is unset, rejected, or withdrawn).
  const draftAccepted = draftOverride === null ? Boolean(isAccepted) : draftOverride;

  useEffect(() => {
    if (!dialogVisible) {
      setDraftOverride(null);
    }
  }, [dialogVisible]);

  // Move focus into the Preferences modal on open, and restore focus to the
  // original opener trigger (Footer link, Privacy Policy button, or Banner) on close.
  useEffect(() => {
    const wasOpen = wasPreferencesOpenRef.current;
    wasPreferencesOpenRef.current = dialogVisible;

    if (!dialogVisible && !wasOpen) {
      return;
    }

    syncPreferencesDialogFocus({
      isOpen: dialogVisible,
      wasOpen,
      previousFocusRef,
      modalContainer: modalDialogRef.current,
      initialFocusEl: closeButtonRef.current,
      bannerFallbackEl: bannerManageButtonRef.current,
      preferBannerFallback: openedFromBannerRef.current && decision === null,
    });

    if (!dialogVisible && wasOpen) {
      openedFromBannerRef.current = false;
    }
  }, [dialogVisible, decision]);

  // Keep Tab / Shift+Tab trapped inside modal and close cleanly on Escape.
  useEffect(() => {
    if (!dialogVisible) return undefined;

    function onWindowKeyDown(event) {
      handlePreferencesModalKeyDown(event, {
        container: modalDialogRef.current,
        onClose: closePreferences,
      });
    }

    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [dialogVisible, closePreferences]);

  if (isPortalRoute) {
    return null;
  }

  const showInitialBanner =
    hasLoaded && decision === null && !isPreferencesOpen;

  function handleOpenPreferencesFromBanner() {
    openedFromBannerRef.current = true;
    openPreferences();
  }

  async function handleAccept() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await acceptAdvertisingCookies();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRejectOrWithdraw() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (isAccepted) {
        await withdrawAdvertisingConsent();
      } else {
        await rejectAdvertisingCookies();
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSavePreferences() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (draftAccepted) {
        await acceptAdvertisingCookies();
      } else if (isAccepted) {
        await withdrawAdvertisingConsent();
      } else {
        await rejectAdvertisingCookies();
      }
    } finally {
      setIsSaving(false);
    }
  }

  const savedStatusLabel = isAccepted
    ? 'Accepted'
    : isWithdrawn
      ? 'Withdrawn (Disabled)'
      : decision === 'rejected'
        ? 'Rejected (Disabled)'
        : 'Not set (Disabled by default)';

  const updatedLabel = formatTimestampLabel(updatedAt);

  return (
    <>
      {showInitialBanner && (
        <section
          role="region"
          aria-label="Advertising cookie preferences"
          data-testid="advertising-consent-banner"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-lf-line bg-white/97 p-4 shadow-[0_-10px_35px_rgba(16,37,65,0.12)] backdrop-blur sm:p-5"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-1.5">
              <div className="flex items-center gap-2">
                <Shield
                  className="h-4 w-4 shrink-0 text-lf-green-dark"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-extrabold text-lf-navy sm:text-base">
                  Optional Advertising Preferences
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-[#40536a] sm:text-sm">
                Essential website features remain active so you can explore and
                submit a loan enquiry. Optionally, if you accept advertising
                cookies, MUKTIVA uses Meta Pixel for Meta (Facebook / Instagram)
                advertising measurement and campaign optimization. You can accept,
                reject, or change your preference anytime.{' '}
                <Link
                  to="/privacy-policy"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Privacy Policy
                </Link>{' '}
                &middot;{' '}
                <Link
                  to="/cookie-policy"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Cookie Policy
                </Link>
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0">
              <Button
                ref={bannerManageButtonRef}
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenPreferencesFromBanner}
                disabled={isSaving}
                className="w-full sm:w-auto"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Manage Preferences
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleRejectOrWithdraw}
                disabled={isSaving}
                className="w-full sm:w-auto"
              >
                Reject Advertising Cookies
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleAccept}
                disabled={isSaving}
                className="w-full sm:w-auto"
              >
                Accept Advertising Cookies
              </Button>
            </div>
          </div>
        </section>
      )}

      {isPreferencesOpen && (
        <div
          ref={modalDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="muktiva-advertising-preferences-title"
          data-testid="advertising-preferences-modal"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-lf-navy/60 p-4 backdrop-blur-xs focus:outline-none"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[18px] border border-lf-line bg-white p-6 shadow-[0_24px_65px_rgba(16,37,65,0.24)] sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-lf-line pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark">
                  <Shield className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="muktiva-advertising-preferences-title"
                    className="text-lg font-extrabold text-lf-navy sm:text-xl"
                  >
                    Privacy &amp; Advertising Preferences
                  </h2>
                  <p className="mt-0.5 text-xs text-lf-muted sm:text-sm">
                    Separate from submitting a personal loan enquiry
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closePreferences}
                aria-label="Close privacy preferences"
                className="cursor-pointer rounded-lg p-1.5 text-lf-muted transition-colors hover:bg-lf-bg hover:text-lf-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lf-green"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Essential Functionality Card */}
              <div className="rounded-xl border border-lf-line bg-lf-bg/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-lf-navy">
                    Essential Website Functionality
                  </h3>
                  <span className="rounded-full border border-lf-green-border bg-lf-green-soft px-2.5 py-0.5 text-xs font-bold text-lf-green-dark">
                    Always Enabled
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#40536a] sm:text-sm">
                  Keeps navigation, enquiry form validation, security protections,
                  and session handling working cleanly. Rejecting advertising
                  cookies never restricts essential features.
                </p>
              </div>

              {/* Analytics Measurement Card (Google Analytics 4) */}
              <div className="rounded-xl border border-lf-line bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-md">
                    <h3 className="text-sm font-bold text-lf-navy">
                      Google Analytics 4 (Measurement)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#40536a] sm:text-sm">
                      Helps measure aggregate page visits and form interactions
                      with path and query PII sanitization enabled. Never sells or
                      exposes enquiry form values.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSaving}
                    onClick={() => setAnalyticsEnabled?.(!analyticsEnabled)}
                  >
                    {analyticsEnabled !== false
                      ? 'Pause Analytics'
                      : 'Enable Analytics'}
                  </Button>
                </div>
                <p className="mt-2 text-xs text-lf-muted">
                  Analytics status:{' '}
                  <strong className="text-lf-navy">
                    {analyticsEnabled !== false ? 'Active' : 'Paused on this browser'}
                  </strong>
                </p>
              </div>

              {/* Optional Meta Pixel Advertising Measurement Card */}
              <div className="rounded-xl border border-lf-line bg-white p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-lf-navy">
                      Meta Pixel Advertising Cookies (Optional)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#40536a] sm:text-sm">
                      Used only when you opt in to measure advertising performance
                      and optimize campaigns across Meta technologies (Facebook /
                      Instagram). Tracks public page visits (<code>PageView</code>)
                      and verified enquiry completion (<code>Lead</code>) without
                      sending your name, mobile number, income, company, loan
                      amount, EMI, purpose, or reference ID as event parameters.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftAccepted}
                    aria-label="Toggle Meta Pixel advertising cookies"
                    disabled={isSaving}
                    onClick={() =>
                      setDraftOverride((prev) =>
                        prev === null ? !Boolean(isAccepted) : !prev
                      )
                    }
                    className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lf-green focus-visible:ring-offset-2 ${
                      draftAccepted
                        ? 'border-lf-green bg-lf-green'
                        : 'border-[#c4cfdb] bg-[#dfe6ee]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                        draftAccepted ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#edf1f4] pt-3 text-xs text-lf-muted">
                  <span>
                    Saved status:{' '}
                    <strong className="text-lf-navy">{savedStatusLabel}</strong>
                  </span>
                  <span>Policy version: {policyVersion}</span>
                  {updatedLabel && <span>Updated: {updatedLabel}</span>}
                </div>

                {isAccepted && (
                  <p className="mt-2.5 rounded-lg bg-lf-bg px-3 py-2 text-xs leading-relaxed text-[#40536a]">
                    Withdrawing consent stops future Meta Pixel events on this
                    browser and signals opt-out to the active script immediately.
                    Events transmitted prior to withdrawal cannot be retroactively
                    recalled.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-lf-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Link
                to="/privacy-policy"
                onClick={closePreferences}
                className="text-center text-xs font-bold text-lf-green-dark underline hover:text-lf-navy sm:text-left sm:text-sm"
              >
                View Privacy Policy
              </Link>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleRejectOrWithdraw}
                  disabled={isSaving}
                >
                  {isAccepted
                    ? 'Withdraw Consent'
                    : 'Reject Advertising Cookies'}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleSavePreferences}
                  disabled={isSaving}
                >
                  Save Preferences
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
