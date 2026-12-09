import { useState } from 'react';
import { Eye, EyeOff, Info, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { maskPanDisplay } from '../../utils/enquiryValidation';
import FormField from './FormField';

export default function Step4CibilConsentPan({
  formData,
  errors,
  onFieldChange,
  onFieldBlur,
}) {
  const [showPanPlain, setShowPanPlain] = useState(false);

  const consentChecked = formData.cibilConsent === true;
  const normalizedPan = String(formData.pan || '').trim().toUpperCase();
  const panMaskedPreview = maskPanDisplay(normalizedPan);

  function handleConsentToggle(checked) {
    onFieldChange('cibilConsent', checked);
    if (!checked) {
      // Clear un-consented PAN cleanly when bureau consent is unchecked
      onFieldChange('pan', '');
    }
    onFieldBlur('cibilConsent');
  }

  function handlePanChange(rawValue) {
    if (!consentChecked) return;
    const cleaned = rawValue
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 10);
    onFieldChange('pan', cleaned);
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5EDF7] pb-4">
        <h2 className="text-xl font-extrabold text-[#102B68]">
          Step 4: CIBIL Bureau Consent &amp; PAN
        </h2>
        <p className="mt-1 text-sm text-[#52627E]">
          Understand why credit bureau readiness may be reviewed before entering
          your PAN.
        </p>
      </div>

      {/* Transparent Educational & Honest API Status Notice */}
      <div className="space-y-3 rounded-2xl border border-[#C9DCFF] bg-[#EDF6FF] p-5 text-sm text-[#172B4D]">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-[#1558D6]"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-extrabold text-[#102B68]">
              Why Credit Bureau Evaluation May Be Requested
            </h3>
            <p className="mt-1 leading-relaxed text-[#52627E]">
              When enabled with an authorised Indian credit bureau provider
              (such as TransUnion CIBIL), your PAN may be used solely to request
              and evaluate credit readiness for your stated loan enquiry.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-950">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>
            <strong>Important Honest Disclosure:</strong> Live credit bureau
            retrieval is currently pending authorised bureau API credentials on
            this platform (<code>CIBIL_INTEGRATION_NOT_CONFIGURED</code>). Submitting
            now records your separate bureau consent and masked PAN format check
            cleanly without pulling or fabricating a live CIBIL score.
          </span>
        </div>
      </div>

      {/* Separate Unchecked CIBIL Consent Checkbox */}
      <FormField
        id="customer-cibilConsent"
        label="Separate Credit Bureau Consent"
        required
        error={errors.cibilConsent}
      >
        <label
          htmlFor="customer-cibilConsent"
          className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
            consentChecked
              ? 'border-[#BCE6C6] bg-[#E9F8ED]'
              : errors.cibilConsent
                ? 'border-[#b42318] bg-rose-50/40'
                : 'border-[#E5EDF7] bg-white hover:border-[#1558D6]'
          }`}
        >
          <input
            id="customer-cibilConsent"
            name="cibilConsent"
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => handleConsentToggle(e.target.checked)}
            aria-invalid={Boolean(errors.cibilConsent)}
            aria-describedby={
              errors.cibilConsent ? 'customer-cibilConsent-error' : undefined
            }
            className="mt-1 h-4 w-4 shrink-0 accent-[#1558D6] cursor-pointer"
          />
          <span className="text-xs leading-relaxed text-[#172B4D] sm:text-sm">
            I voluntarily authorise the relevant authorised credit bureau/service
            provider to process my credit information for the stated loan enquiry
            purpose, subject to the applicable privacy notice and terms. Checking
            this box unlocks the PAN field below and is separate from general
            enquiry contact consent.
          </span>
        </label>
      </FormField>

      {/* PAN Field — Strictly Disabled Until CIBIL Consent Checkbox Checked */}
      <FormField
        id="customer-pan"
        label="Permanent Account Number (PAN)"
        required
        hint={
          !consentChecked
            ? 'Locked until CIBIL consent is ticked'
            : panMaskedPreview
              ? `Masked storage preview: ${panMaskedPreview}`
              : 'Format: ABCDE1234F'
        }
        error={errors.pan}
      >
        <div className="relative">
          <input
            id="customer-pan"
            name="pan"
            type={showPanPlain ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            maxLength={10}
            disabled={!consentChecked}
            placeholder={
              consentChecked
                ? 'ABCDE1234F'
                : 'Tick separate CIBIL consent above to unlock PAN input'
            }
            value={formData.pan}
            onChange={(e) => handlePanChange(e.target.value)}
            onBlur={() => {
              if (consentChecked) onFieldBlur('pan');
            }}
            aria-invalid={Boolean(errors.pan)}
            aria-describedby={errors.pan ? 'customer-pan-error' : undefined}
            className={`tabular-nums w-full rounded-xl border px-3.5 py-3 pr-11 text-sm font-bold tracking-wider transition-colors focus:outline-none focus:ring-3 ${
              !consentChecked
                ? 'cursor-not-allowed border-[#E5EDF7] bg-[#F7FAFF] text-[#52627E] placeholder:font-normal placeholder:tracking-normal'
                : errors.pan
                  ? 'border-[#b42318] bg-white text-[#172B4D] focus:border-[#b42318] focus:ring-rose-200'
                  : 'border-[#d8e5f8] bg-white text-[#102B68] focus:border-[#1558D6] focus:ring-[#1558D6]/15'
            }`}
          />

          <button
            type="button"
            disabled={!consentChecked}
            onClick={() => setShowPanPlain((prev) => !prev)}
            aria-label={showPanPlain ? 'Hide PAN characters' : 'Show PAN characters'}
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#52627E] hover:text-[#102B68] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {showPanPlain ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E5EDF7] bg-[#F7FAFF] px-4 py-3 text-xs text-[#52627E]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#17852E]" aria-hidden="true" />
        <span>
          <strong>Data Minimization Protection:</strong> Your PAN is never stored
          in browser draft storage, never sent in Telegram/email notifications,
          and stored masked cleanly (e.g., <code>ABXXXXXX4F</code>) until the
          authorised CIBIL API integration is enabled.
        </span>
      </div>
      <p className="flex items-start gap-2 text-xs text-[#52627E]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1558D6]" aria-hidden="true" />
        Checking this consent box satisfies your application bureau acknowledgement
        and does not replace applicable statutory disclosures once live API processing begins.
      </p>
    </div>
  );
}
