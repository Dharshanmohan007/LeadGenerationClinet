import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import Button from '../../components/common/Button';
import EnquiryStepper from '../../components/enquiry/EnquiryStepper';
import Step1OtpVerification from '../../components/enquiry/Step1OtpVerification';
import Step2PersonalDetails from '../../components/enquiry/Step2PersonalDetails';
import Step3FinancialDetails from '../../components/enquiry/Step3FinancialDetails';
import Step4CibilConsentPan from '../../components/enquiry/Step4CibilConsentPan';
import Step5ReviewSubmit from '../../components/enquiry/Step5ReviewSubmit';
import {
  useCustomerApplicationState,
} from '../../context/CustomerApplicationStateContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import {
  trackEnquiryStart,
  trackEnquirySubmit,
} from '../../services/analytics';
import {
  saveCustomerDraft,
  submitVerifiedCustomerApplication,
} from '../../services/customerService';
import { submitEnquiry } from '../../services/enquiryService';
import { trackMetaLead } from '../../services/metaPixel';
import {
  buildCustomerEnquiryPayload,
  buildEnquiryPayload,
  CUSTOMER_APPLICATION_STEPS,
  INITIAL_CUSTOMER_APPLICATION,
  PRODUCT_TYPE_OPTIONS,
  validateCompleteCustomerApplication,
  validateCompleteEnquiry,
  validateCustomerField,
  validateCustomerStep,
} from '../../utils/enquiryValidation';

/**
 * Legacy-compatible export preserved for unit tests covering consent & GA4/Meta Lead tracking.
 */
export async function submitAndTrackEnquiry({
  formData,
  submitEnquiryFn = submitEnquiry,
  trackGaSubmitFn = trackEnquirySubmit,
  trackMetaLeadFn = trackMetaLead,
  navigateFn,
}) {
  const validationResult = validateCompleteEnquiry(formData);
  if (!validationResult.isValid) {
    return {
      submitted: false,
      validationResult,
    };
  }

  const payload = buildEnquiryPayload(formData);
  const confirmation = await submitEnquiryFn(payload);

  const officialReferenceId =
    typeof confirmation?.referenceId === 'string'
      ? confirmation.referenceId.trim()
      : '';

  if (!officialReferenceId) {
    throw new Error(
      'Your request reached the server, but no official enquiry reference ID was returned. Please verify with support before resubmitting.'
    );
  }

  trackGaSubmitFn({ formType: 'personal_loan_enquiry' });
  trackMetaLeadFn({ hasReferenceId: true });

  navigateFn?.('/application-success', {
    replace: true,
    state: {
      submissionConfirmed: true,
      referenceId: officialReferenceId,
      applicantName: payload.name,
      message: confirmation?.message,
    },
  });

  return {
    submitted: true,
    referenceId: officialReferenceId,
    message: confirmation?.message,
  };
}

/**
 * Validates and submits a completed 5-step OTP-verified customer application
 * to POST /api/customer/enquiries and navigates only after backend confirmation.
 */
export async function submitVerifiedCustomerEnquiry({
  formData,
  idempotencyKey = '',
  submitFn = submitVerifiedCustomerApplication,
  trackGaSubmitFn = trackEnquirySubmit,
  trackMetaLeadFn = trackMetaLead,
  navigateFn,
}) {
  const validationResult = validateCompleteCustomerApplication(formData, 2);
  if (!validationResult.isValid) {
    return { submitted: false, validationResult };
  }

  const payload = buildCustomerEnquiryPayload(formData, idempotencyKey);
  const confirmation = await submitFn(payload);

  const officialReferenceId =
    typeof confirmation?.referenceId === 'string'
      ? confirmation.referenceId.trim()
      : '';

  if (!officialReferenceId) {
    throw new Error(
      'Your request reached the server, but no official enquiry reference ID was returned. Please verify in your Customer Portal before resubmitting.'
    );
  }

  trackGaSubmitFn({ formType: 'personal_loan_enquiry' });
  trackMetaLeadFn({ hasReferenceId: true });

  navigateFn?.('/application-success', {
    replace: true,
    state: {
      submissionConfirmed: true,
      referenceId: officialReferenceId,
      cibilStatus: confirmation?.cibilStatus || 'CIBIL_INTEGRATION_NOT_CONFIGURED',
      panMasked: confirmation?.panMasked || '',
      applicantName: payload.name,
      message: confirmation?.message,
    },
  });

  return {
    submitted: true,
    referenceId: officialReferenceId,
    cibilStatus: confirmation?.cibilStatus,
    message: confirmation?.message,
  };
}

export default function ApplyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { customer, isAuthenticated } = useCustomerAuth();
  const {
    applicationState,
    saveApplicationState,
    markOtpVerifiedInWizard,
    markPolicyReviewed,
    markPendingFormReturn,
    resetApplicationState,
  } = useCustomerApplicationState();

  const requestedProduct = searchParams.get('product');
  const validRequestedProduct = PRODUCT_TYPE_OPTIONS.includes(requestedProduct)
    ? requestedProduct
    : '';

  const isExplicitRestart = Boolean(location.state?.restartApplication);
  const canResumeInMemoryState = Boolean(
    !isExplicitRestart &&
      applicationState?.hasActiveDraft &&
      applicationState?.otpVerifiedInWizard &&
      (!applicationState.activeCustomerMobile ||
        !customer?.mobile ||
        applicationState.activeCustomerMobile === customer.mobile)
  );

  const [hasVerifiedInThisVisit, setHasVerifiedInThisVisit] = useState(() =>
    canResumeInMemoryState ? Boolean(applicationState.otpVerifiedInWizard) : false
  );
  const [currentStep, setCurrentStep] = useState(() => {
    if (canResumeInMemoryState && applicationState.currentStep >= 1) {
      return applicationState.currentStep;
    }
    return 1;
  });
  const [formData, setFormData] = useState(() => {
    if (canResumeInMemoryState && applicationState.formData) {
      return {
        ...INITIAL_CUSTOMER_APPLICATION,
        ...applicationState.formData,
        productType:
          applicationState.formData.productType || validRequestedProduct,
        mobile: customer?.mobile || applicationState.formData.mobile || '',
      };
    }
    return {
      ...INITIAL_CUSTOMER_APPLICATION,
      productType: validRequestedProduct,
    };
  });
  const [errors, setErrors] = useState(() =>
    canResumeInMemoryState ? applicationState.errors || {} : {}
  );
  const [touched, setTouched] = useState(() =>
    canResumeInMemoryState ? applicationState.touched || {} : {}
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [apiError, setApiError] = useState('');

  const submitInFlightRef = useRef(false);
  const hasTrackedLeadRef = useRef(false);
  const hasTrackedFormStartRef = useRef(false);
  const handledRestartTokenRef = useRef(null);
  const latestFormDataRef = useRef(formData);
  const idempotencyKeyRef = useRef(
    `mkt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
  );

  // If user clicks "Apply Now" from the Navbar while already inside `/apply`, restart cleanly from Step 1
  useEffect(() => {
    const token = location.state?.restartApplication;
    if (!token || handledRestartTokenRef.current === token) return;
    handledRestartTokenRef.current = token;
    resetApplicationState();
    const freshData = {
      ...INITIAL_CUSTOMER_APPLICATION,
      productType: validRequestedProduct,
    };
    latestFormDataRef.current = freshData;
    setHasVerifiedInThisVisit(false);
    setCurrentStep(1);
    setFormData(freshData);
    setErrors({});
    setTouched({});
    setApiError('');
    hasTrackedFormStartRef.current = false;
    hasTrackedLeadRef.current = false;
  }, [location.state?.restartApplication, resetApplicationState, validRequestedProduct]);

  // Synchronize live wizard state (including Step 4/5 PAN & review fields) in memory
  // so viewing Privacy Policy or Terms and Conditions never erases entered values.
  useEffect(() => {
    if (hasTrackedLeadRef.current || !hasVerifiedInThisVisit) return;
    saveApplicationState({
      otpVerifiedInWizard: true,
      activeCustomerMobile: customer?.mobile || formData.mobile || '',
      currentStep,
      formData,
      errors,
      touched,
    });
  }, [
    currentStep,
    formData,
    errors,
    touched,
    hasVerifiedInThisVisit,
    customer?.mobile,
    saveApplicationState,
  ]);

  function handleFieldChange(fieldName, value) {
    if (!hasTrackedFormStartRef.current) {
      hasTrackedFormStartRef.current = true;
      trackEnquiryStart({ formType: 'personal_loan_enquiry' });
    }

    latestFormDataRef.current = {
      ...latestFormDataRef.current,
      [fieldName]: value,
    };

    setFormData((prev) => ({
      ...prev,
      [fieldName]: value,
    }));

    if (apiError) setApiError('');

    if (touched[fieldName] || errors[fieldName]) {
      const fieldError = validateCustomerField(fieldName, value);
      setErrors((prev) => {
        const next = { ...prev };
        if (fieldError) next[fieldName] = fieldError;
        else delete next[fieldName];
        return next;
      });
    }
  }

  function handleFieldBlur(fieldName) {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const fieldError = validateCustomerField(
      fieldName,
      latestFormDataRef.current[fieldName]
    );
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) next[fieldName] = fieldError;
      else delete next[fieldName];
      return next;
    });
  }

  function scrollToTop() {
    if (typeof window === 'undefined') return;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  async function persistNonSensitiveDraft(nextStepNumber) {
    if (!isAuthenticated || nextStepNumber < 2) return;
    setIsSavingDraft(true);
    try {
      await saveCustomerDraft({
        currentStep: Math.min(Math.max(nextStepNumber, 2), 5),
        draftData: latestFormDataRef.current,
      });
    } catch {
      // Non-blocking draft persistence failure never blocks the wizard flow
    } finally {
      setIsSavingDraft(false);
    }
  }

  async function handleNextStep() {
    setApiError('');
    const { isValid, errors: stepErrors } = validateCustomerStep(
      currentStep,
      formData
    );
    if (!isValid) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      return;
    }

    const nextStep = Math.min(currentStep + 1, 5);
    await persistNonSensitiveDraft(nextStep);
    setCurrentStep(nextStep);
    scrollToTop();
  }

  function handlePreviousStep() {
    if (isSubmitting) return;
    setApiError('');
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    scrollToTop();
  }

  function handleEditStep(targetStep) {
    if (isSubmitting || targetStep > currentStep) return;
    setApiError('');
    setCurrentStep(targetStep);
    scrollToTop();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitInFlightRef.current || isSubmitting || hasTrackedLeadRef.current) {
      return;
    }

    if (!isAuthenticated || !customer?.mobileVerified) {
      setApiError('Please complete OTP mobile verification cleanly first.');
      setCurrentStep(1);
      return;
    }

    setApiError('');
    const { isValid, errors: allErrors, firstInvalidStep } =
      validateCompleteCustomerApplication(formData, 2);

    if (!isValid) {
      setErrors(allErrors);
      if (firstInvalidStep) setCurrentStep(firstInvalidStep);
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmitting(true);

    try {
      const outcome = await submitVerifiedCustomerEnquiry({
        formData,
        idempotencyKey: idempotencyKeyRef.current,
        trackMetaLeadFn: (params) => {
          if (hasTrackedLeadRef.current) return false;
          hasTrackedLeadRef.current = true;
          return trackMetaLead(params);
        },
        navigateFn: navigate,
      });
      if (outcome?.submitted) {
        resetApplicationState();
      }
    } catch (error) {
      setApiError(
        error?.message ||
          'We could not submit your application right now. Please try again.'
      );
    } finally {
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-[#F5F8FD] py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C9DCFF] bg-white px-4 py-1.5 text-xs font-extrabold text-[#102B68] shadow-[0_4px_12px_rgba(25,63,125,0.04)]">
              <ShieldCheck className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
              Verified Customer Application Journey
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#102B68] sm:text-3xl">
              Personal Loan Application Enquiry
            </h1>
            <p className="mt-1 text-sm text-[#52627E] sm:text-base">
              Mobile OTP &middot; Personal &amp; Financial Details &middot; CIBIL
              Notice &middot; Review &amp; Reference ID
            </p>
          </div>
          <Link
            to={isAuthenticated ? '/customer/portal' : '/customer/login'}
            className="inline-flex items-center gap-2 self-start rounded-full border border-[#cbdcf7] bg-white px-4 py-2 text-xs font-extrabold text-[#102B68] shadow-2xs hover:bg-[#EDF6FF]"
          >
            <FileCheck2 className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
            {isAuthenticated ? 'My Applications Portal' : 'Track Existing Enquiry'}
          </Link>
        </div>

        {/* Reference 2-Column Workspace Layout (.workspace: 260px sidebar + main panel) */}
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          {/* Desktop Application Navigation Sidebar matching .side */}
          <aside className="sticky top-24 hidden rounded-[18px] border border-[#E7EDF6] bg-white p-4 shadow-[0_8px_24px_rgba(25,63,125,0.045)] lg:block">
            <p className="px-2 text-xs font-extrabold uppercase tracking-wider text-[#52627E]">
              My Application
            </p>
            <p className="mt-1 px-2 text-xs font-bold text-[#1558D6]">
              {formData.productType || 'Loan Application'}
            </p>

            <nav aria-label="Application steps" className="mt-3 space-y-1.5">
              {CUSTOMER_APPLICATION_STEPS.map((step) => {
                const isCompleted = currentStep > step.number;
                const isCurrent = currentStep === step.number;
                const canJumpBack = step.number < currentStep && !isSubmitting;

                return (
                  <button
                    key={step.number}
                    type="button"
                    disabled={!canJumpBack}
                    onClick={() => canJumpBack && handleEditStep(step.number)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                      isCurrent
                        ? 'border-l-[3px] border-[#1558D6] bg-[#EDF4FF] font-extrabold text-[#1558D6]'
                        : isCompleted
                          ? 'cursor-pointer bg-[#F7FAFF] text-[#102B68] hover:bg-[#EDF6FF]'
                          : 'cursor-default text-[#52627E] opacity-75'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        isCompleted
                          ? 'bg-[#17852E] text-white'
                          : isCurrent
                            ? 'bg-[#1558D6] text-white'
                            : 'bg-[#EDF5FF] text-[#52627E]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        step.number
                      )}
                    </span>
                    <span className="truncate">{step.title}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-[#E7EDF6] pt-3">
              <Link
                to={isAuthenticated ? '/customer/portal' : '/customer/login'}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#102B68] hover:bg-[#EDF6FF]"
              >
                <FileCheck2 className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
                Customer Portal
              </Link>
            </div>
          </aside>

          {/* Main Wizard Column */}
          <div className="min-w-0">
            {/* 5-Step Progress Indicator */}
            <EnquiryStepper
              currentStep={currentStep}
              steps={CUSTOMER_APPLICATION_STEPS}
              showDesktopPills={false}
            />

            {/* Wizard Surface (.contentbox) */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-[20px] border border-[#E7EDF6] bg-white p-6 shadow-[0_12px_32px_rgba(25,63,125,0.06)] sm:p-8"
            >
          {currentStep === 1 && (
            <Step1OtpVerification
              initialMobile=""
              purpose="enquiry_verification"
              allowAuthenticatedSessionSkip={hasVerifiedInThisVisit}
              heading="Step 1: Verify Your 10-Digit Mobile Number"
              subheading="We verify Indian mobile ownership by OTP before saving drafts or creating an enquiry."
              onVerified={(verifiedCustomer) => {
                const freshData = {
                  ...INITIAL_CUSTOMER_APPLICATION,
                  productType: validRequestedProduct,
                  mobile: verifiedCustomer?.mobile || '',
                };
                latestFormDataRef.current = freshData;
                setFormData(freshData);
                setErrors({});
                setTouched({});
                setHasVerifiedInThisVisit(true);
                markOtpVerifiedInWizard(verifiedCustomer?.mobile || '');
                saveApplicationState({
                  otpVerifiedInWizard: true,
                  activeCustomerMobile: verifiedCustomer?.mobile || '',
                  currentStep: 2,
                  formData: freshData,
                  errors: {},
                  touched: {},
                });
                setCurrentStep(2);
                scrollToTop();
              }}
              onSkipNext={() => {
                setCurrentStep(2);
                scrollToTop();
              }}
            />
          )}

          {currentStep === 2 && (
            <Step2PersonalDetails
              formData={formData}
              verifiedMobile={customer?.mobile || formData.mobile}
              errors={errors}
              onFieldChange={handleFieldChange}
              onFieldBlur={handleFieldBlur}
            />
          )}

          {currentStep === 3 && (
            <Step3FinancialDetails
              formData={formData}
              errors={errors}
              onFieldChange={handleFieldChange}
              onFieldBlur={handleFieldBlur}
            />
          )}

          {currentStep === 4 && (
            <Step4CibilConsentPan
              formData={formData}
              errors={errors}
              onFieldChange={handleFieldChange}
              onFieldBlur={handleFieldBlur}
            />
          )}

          {currentStep === 5 && (
            <Step5ReviewSubmit
              formData={formData}
              verifiedMobile={customer?.mobile || formData.mobile}
              errors={errors}
              onFieldChange={handleFieldChange}
              onFieldBlur={handleFieldBlur}
              onEditStep={handleEditStep}
              reviewedPolicies={applicationState.reviewedPolicies}
              onMarkPolicyReviewed={markPolicyReviewed}
              onBeforeOpenPolicy={() => {
                saveApplicationState({
                  activeCustomerMobile: customer?.mobile || formData.mobile || '',
                  currentStep: 5,
                  formData,
                  errors,
                  touched,
                  hasPendingFormReturn: true,
                });
                markPendingFormReturn(true);
              }}
            />
          )}

          {/* API Submission Error */}
          {apiError && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-[#b42318]"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#b42318]"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">Submission Unsuccessful</p>
                <p className="mt-0.5">{apiError}</p>
              </div>
            </div>
          )}

          {/* Navigation Controls for Steps 2–5 (Step 1 handles OTP dispatch/verify inside Step1) */}
          {currentStep >= 2 && (
            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#E5EDF7] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePreviousStep}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </Button>
                {isSavingDraft && (
                  <span className="text-xs font-medium text-[#52627E]">
                    Saving progress...
                  </span>
                )}
              </div>

              <div>
                {currentStep < 5 ? (
                  <Button
                    type="button"
                    variant="blue"
                    size="lg"
                    onClick={handleNextStep}
                    className="w-full sm:w-auto"
                  >
                    Save &amp; Continue
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="lg"
                    isLoading={isSubmitting}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    {isSubmitting ? (
                      'Submitting Application...'
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Submit Enquiry
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
