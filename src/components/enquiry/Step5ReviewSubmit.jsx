import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Edit3, Lock, ShieldCheck } from 'lucide-react';
import {
  hasReviewedAnyLegalPolicy,
  useCustomerApplicationState,
} from '../../context/CustomerApplicationStateContext';
import { formatINR, formatLoanAmountLabel } from '../../utils/formatters';
import { maskPanDisplay } from '../../utils/enquiryValidation';
import { getPartnerNoticeConfig } from '../../utils/partnerNotice';
import FormField from './FormField';

export default function Step5ReviewSubmit({
  formData,
  verifiedMobile,
  errors,
  onFieldChange,
  onFieldBlur,
  onEditStep,
  reviewedPolicies: reviewedPoliciesProp,
  onMarkPolicyReviewed: onMarkPolicyReviewedProp,
  onBeforeOpenPolicy,
}) {
  const navigate = useNavigate();
  const partnerNotice = getPartnerNoticeConfig();
  const { applicationState, markPolicyReviewed, markPendingFormReturn } =
    useCustomerApplicationState();

  const reviewedPolicies =
    reviewedPoliciesProp || applicationState.reviewedPolicies;
  const hasReviewedPolicy = hasReviewedAnyLegalPolicy(reviewedPolicies);

  const saveAndMarkPolicy = (policyKey) => {
    if (typeof onBeforeOpenPolicy === 'function') {
      onBeforeOpenPolicy();
    } else {
      markPendingFormReturn(true);
    }
    (onMarkPolicyReviewedProp || markPolicyReviewed)(policyKey);
  };

  const handleOpenLegalPolicy = (policyKey) => (event) => {
    event.stopPropagation();
    saveAndMarkPolicy(policyKey);
  };

  const openPolicyOnFirstConsentClick = () => {
    saveAndMarkPolicy('privacyPolicy');
    navigate('/privacy-policy', { state: { fromApplyForm: true } });
  };

  const personalItems = [
    { label: 'Full Legal Name', value: formData.name },
    { label: 'Verified Mobile', value: `+91 ${verifiedMobile || formData.mobile}` },
    { label: 'Email Address', value: formData.email },
    { label: 'City & PIN Code', value: `${formData.city} (${formData.pincode})` },
    { label: 'Loan Product', value: formData.productType },
    { label: 'Loan Purpose', value: formData.purpose },
  ];

  const financialItems = [
    { label: 'Employment Type', value: formData.employment },
    { label: 'Employer / Business', value: formData.company },
    { label: 'Work Location', value: formData.workLocation },
    { label: 'Work Experience', value: formData.experience },
    { label: 'Monthly Income', value: formatINR(formData.income) },
    { label: 'Existing Monthly EMI', value: formatINR(formData.emi) },
    { label: 'Requested Amount', value: formatLoanAmountLabel(formData.amount) },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5EDF7] pb-4">
        <h2 className="text-xl font-extrabold text-[#102B68]">
          Step 5: Review &amp; Submit Enquiry
        </h2>
        <p className="mt-1 text-sm text-[#52627E]">
          Review every entered detail carefully. You can edit any step before
          final submission.
        </p>
      </div>

      {/* Review Summary Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E5EDF7] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#E5EDF7] pb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#102B68]">
              Personal Details
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#1558D6] hover:underline"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Step 2
            </button>
          </div>
          <dl className="mt-3 divide-y divide-[#F1F5FA] text-sm">
            {personalItems.map((item) => (
              <div key={item.label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#52627E]">{item.label}</dt>
                <dd className="text-right font-bold text-[#102B68]">
                  {item.value || '—'}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-2xl border border-[#E5EDF7] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#E5EDF7] pb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#102B68]">
              Employment &amp; Finances
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(3)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#1558D6] hover:underline"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Step 3
            </button>
          </div>
          <dl className="mt-3 divide-y divide-[#F1F5FA] text-sm">
            {financialItems.map((item) => (
              <div key={item.label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#52627E]">{item.label}</dt>
                <dd className="tabular-nums text-right font-bold text-[#102B68]">
                  {item.value || '—'}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Bureau Consent & Masked PAN Verification Box */}
      <div className="rounded-2xl border border-[#E5EDF7] bg-[#F7FAFF] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#102B68]">
            CIBIL Consent &amp; Masked PAN Summary
          </h3>
          <button
            type="button"
            onClick={() => onEditStep(4)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#1558D6] hover:underline"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Step 4
          </button>
        </div>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <span className="block text-xs text-[#52627E]">Separate CIBIL Consent</span>
            <strong className="text-[#17852E]">Granted separately</strong>
          </div>
          <div>
            <span className="block text-xs text-[#52627E]">Masked PAN</span>
            <strong className="tabular-nums text-[#102B68]">
              {maskPanDisplay(formData.pan) || 'Valid format'}
            </strong>
          </div>
          <div>
            <span className="block text-xs text-[#52627E]">Live Credit Check</span>
            <strong className="text-[#102B68]">Pending API integration</strong>
          </div>
        </div>
      </div>

      {/* Partner & Non-Lender Disclosure */}
      <div className="rounded-2xl border border-[#C9DCFF] bg-[#EDF6FF] p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-[#1558D6]"
            aria-hidden="true"
          />
          <div className="space-y-1.5 text-xs leading-relaxed text-[#172B4D] sm:text-sm">
            <p className="font-extrabold text-[#102B68]">
              General Enquiry &amp; Partner Disclosure (Separate From CIBIL Consent)
            </p>
            <p>
              <strong>Partner Follow-Up:</strong> Your enquiry details may be
              reviewed and shared with{' '}
              {partnerNotice.isConfigured
                ? partnerNotice.partnerName
                : 'our authorised lending/distribution partners'}{' '}
              strictly for assisting with your personal loan request.
            </p>
            <p>
              <strong>Next Steps:</strong> Document uploads stay disabled until
              a reviewer asks for specific supporting documents.
            </p>
          </div>
        </div>
      </div>

      {/* Required General Enquiry Consent Checkbox (TCS / Gov-portal style: first click opens policy) */}
      <FormField
        id="customer-consent"
        label="General Enquiry & Privacy Consent"
        required
        error={errors.consent}
      >
        <div
          className={`rounded-2xl border p-4 transition-colors ${
            formData.consent
              ? 'border-[#BCE6C6] bg-[#E9F8ED]'
              : errors.consent
                ? 'border-[#b42318] bg-rose-50/40'
                : 'border-[#E5EDF7] bg-white hover:border-[#1558D6]'
          }`}
        >
          <label
            htmlFor="customer-consent"
            className="flex cursor-pointer items-start gap-3"
          >
            <input
              id="customer-consent"
              name="consent"
              type="checkbox"
              checked={Boolean(formData.consent)}
              onClick={(e) => {
                if (!hasReviewedPolicy && !formData.consent) {
                  e.preventDefault();
                  openPolicyOnFirstConsentClick();
                }
              }}
              onChange={(e) => {
                if (!hasReviewedPolicy && e.target.checked) {
                  openPolicyOnFirstConsentClick();
                  return;
                }
                onFieldChange('consent', e.target.checked);
                onFieldBlur('consent');
              }}
              aria-invalid={Boolean(errors.consent)}
              aria-describedby={
                errors.consent ? 'customer-consent-error' : 'customer-consent-policy-hint'
              }
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#17852E]"
            />
            <span className="text-xs leading-relaxed text-[#172B4D] sm:text-sm">
              I confirm that the information submitted is accurate and voluntarily
              consent to MUKTIVA contacting me and processing this personal loan
              enquiry in accordance with the{' '}
              <Link
                to="/privacy-policy"
                state={{ fromApplyForm: true }}
                onClick={handleOpenLegalPolicy('privacyPolicy')}
                className="font-bold text-[#1558D6] underline hover:text-[#102B68]"
              >
                Privacy Policy
              </Link>
              {reviewedPolicies?.privacyPolicy && (
                <span className="ml-1 inline-block rounded bg-[#E9F8ED] px-1.5 py-0.5 text-[11px] font-bold text-[#17852E]">
                  Viewed
                </span>
              )}{' '}
              and{' '}
              <Link
                to="/terms-and-conditions"
                state={{ fromApplyForm: true }}
                onClick={handleOpenLegalPolicy('termsAndConditions')}
                className="font-bold text-[#1558D6] underline hover:text-[#102B68]"
              >
                Terms and Conditions
              </Link>
              {reviewedPolicies?.termsAndConditions && (
                <span className="ml-1 inline-block rounded bg-[#E9F8ED] px-1.5 py-0.5 text-[11px] font-bold text-[#17852E]">
                  Viewed
                </span>
              )}
              .
            </span>
          </label>

          <p
            id="customer-consent-policy-hint"
            className={`mt-2.5 flex items-center gap-1.5 pl-7 text-xs font-medium ${
              hasReviewedPolicy ? 'text-[#17852E]' : 'text-[#52627E]'
            }`}
          >
            {hasReviewedPolicy ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Policy document reviewed. Click the box above to confirm your consent.
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#1558D6]" aria-hidden="true" />
                Clicking this consent box opens our Privacy Policy and Terms first before enabling consent.
              </>
            )}
          </p>
        </div>
      </FormField>

      {/* Non-Lender Final Decision Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-xs leading-relaxed text-amber-950 sm:text-sm">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <p>
          <strong>Important Disclaimer:</strong> MUKTIVA is an enquiry and
          referral platform, not a bank or direct lender. Submitting an enquiry
          does not check a live CIBIL report or guarantee loan approval.
        </p>
      </div>
    </div>
  );
}
