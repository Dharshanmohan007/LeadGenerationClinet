import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { createDsaManualEnquiry } from '../../../services/dsa/dsaService';
import {
  buildEnquiryPayload,
  INITIAL_ENQUIRY_DATA,
  STEP_FIELD_MAP,
  validateCompleteEnquiry,
  validateEnquiryField,
  validateStepFields,
} from '../../../utils/enquiryValidation';
import Button from '../../common/Button';
import EnquiryStepper from '../../enquiry/EnquiryStepper';
import FinancialDetails from '../../enquiry/FinancialDetails';
import PersonalDetails from '../../enquiry/PersonalDetails';
import ReviewAndConsent from '../../enquiry/ReviewAndConsent';

/**
 * Modal hosting the exact 3-step personal loan enquiry form for DSA manual
 * entry. Submits directly to POST /api/dsa/enquiries/manual.
 */
export default function ManualEnquiryModal({ onClose, onCreated }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(INITIAL_ENQUIRY_DATA);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const submitInFlightRef = useRef(false);
  const latestFormDataRef = useRef(INITIAL_ENQUIRY_DATA);
  const scrollBodyRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  function scrollModalTop() {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleFieldChange(fieldName, value) {
    latestFormDataRef.current = {
      ...latestFormDataRef.current,
      [fieldName]: value,
    };

    setFormData((prev) => ({
      ...prev,
      [fieldName]: value,
    }));

    if (apiError) {
      setApiError('');
    }

    if (touched[fieldName] || errors[fieldName]) {
      const fieldError = validateEnquiryField(fieldName, value);
      setErrors((prev) => {
        const next = { ...prev };
        if (fieldError) {
          next[fieldName] = fieldError;
        } else {
          delete next[fieldName];
        }
        return next;
      });
    }
  }

  function handleFieldBlur(fieldName) {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const fieldError = validateEnquiryField(
      fieldName,
      latestFormDataRef.current[fieldName]
    );
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) {
        next[fieldName] = fieldError;
      } else {
        delete next[fieldName];
      }
      return next;
    });
  }

  function markStepFieldsTouched(stepNumber) {
    const fields = STEP_FIELD_MAP[stepNumber] || [];
    setTouched((prev) => {
      const next = { ...prev };
      fields.forEach((field) => {
        next[field] = true;
      });
      return next;
    });
  }

  function handleNextStep() {
    setApiError('');
    markStepFieldsTouched(currentStep);

    const { isValid, errors: stepErrors } = validateStepFields(
      currentStep,
      formData
    );

    if (!isValid) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      return;
    }

    setCurrentStep((prev) => Math.min(prev + 1, 3));
    scrollModalTop();
  }

  function handlePreviousStep() {
    if (isSubmitting) return;
    setApiError('');
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    scrollModalTop();
  }

  function handleEditStep(targetStep) {
    if (isSubmitting) return;
    setApiError('');
    setCurrentStep(targetStep);
    scrollModalTop();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitInFlightRef.current || isSubmitting) return;

    setApiError('');
    [1, 2, 3].forEach(markStepFieldsTouched);

    const {
      isValid,
      errors: allErrors,
      firstInvalidStep,
    } = validateCompleteEnquiry(formData);

    if (!isValid) {
      setErrors(allErrors);
      if (firstInvalidStep && firstInvalidStep !== currentStep) {
        setCurrentStep(firstInvalidStep);
      }
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmitting(true);

    try {
      const payload = buildEnquiryPayload(formData);
      const res = await createDsaManualEnquiry(payload);
      await onCreated?.(res.enquiry);
      onClose();
    } catch (error) {
      setApiError(
        error?.message ||
          'We could not save this manual enquiry right now. Please try again.'
      );
    } finally {
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-enquiry-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-lf-navy/60 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-lf-line bg-lf-bg shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-lf-line bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="manual-enquiry-modal-title"
                className="text-lg font-bold text-lf-navy"
              >
                Add Manual Personal Loan Enquiry
              </h2>
              <p className="text-xs text-lf-muted">
                Your details &middot; Loan requirement &middot; Review &amp;
                consent
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close manual enquiry modal"
            className="rounded-lg p-1.5 text-lf-muted hover:bg-lf-bg hover:text-lf-navy cursor-pointer disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable 3-Step Enquiry Body */}
        <div ref={scrollBodyRef} className="overflow-y-auto p-5 sm:p-6">
          <EnquiryStepper currentStep={currentStep} />

          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-[18px] border border-lf-line bg-white p-5 shadow-[0_18px_55px_rgba(16,37,65,0.09)] sm:p-7"
          >
            {currentStep === 1 && (
              <PersonalDetails
                formData={formData}
                errors={errors}
                onFieldChange={handleFieldChange}
                onFieldBlur={handleFieldBlur}
              />
            )}

            {currentStep === 2 && (
              <FinancialDetails
                formData={formData}
                errors={errors}
                onFieldChange={handleFieldChange}
                onFieldBlur={handleFieldBlur}
              />
            )}

            {currentStep === 3 && (
              <ReviewAndConsent
                formData={formData}
                errors={errors}
                onFieldChange={handleFieldChange}
                onFieldBlur={handleFieldBlur}
                onEditStep={handleEditStep}
                isDsaManual
              />
            )}

            {apiError && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-[#b42318]"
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

            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-lf-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {currentStep > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handlePreviousStep}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </Button>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                {currentStep < 3 ? (
                  <Button
                    type="button"
                    onClick={handleNextStep}
                    className="w-full sm:w-auto"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    isLoading={isSubmitting}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    {isSubmitting ? (
                      'Saving Enquiry...'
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
          </form>
        </div>
      </div>
    </div>
  );
}
