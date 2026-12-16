import { Briefcase, Building2, Info, Landmark, UserCheck } from 'lucide-react';
import {
  CUSTOMER_EMPLOYMENT_OPTIONS,
  EXISTING_LOAN_TYPE_OPTIONS,
  LOAN_AMOUNT_PRESETS,
  MAX_LOAN_AMOUNT,
  MIN_LOAN_AMOUNT,
  WORK_EXPERIENCE_OPTIONS,
} from '../../utils/enquiryValidation';
import { formatINR } from '../../utils/formatters';
import CustomSelect from '../common/CustomSelect';
import FormField from './FormField';

const INPUT_BASE_CLASSES =
  'w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-[#172B4D] placeholder:text-[#52627E] transition-colors focus:outline-none focus:ring-3';

function getInputClasses(hasError) {
  return `${INPUT_BASE_CLASSES} ${
    hasError
      ? 'border-[#b42318] focus:border-[#b42318] focus:ring-rose-200'
      : 'border-[#d8e5f8] focus:border-[#1558D6] focus:ring-[#1558D6]/15'
  }`;
}

export default function Step3FinancialDetails({
  formData,
  errors,
  onFieldChange,
  onFieldBlur,
}) {
  const isBusinessOrSelf =
    formData.employment === 'Self-employed' || formData.employment === 'Business owner';

  function handleNumericChange(fieldName, rawValue) {
    onFieldChange(fieldName, rawValue.replace(/\D/g, ''));
  }

  function toggleExistingLoanType(option) {
    const current = Array.isArray(formData.existingLoanTypes)
      ? formData.existingLoanTypes
      : [];
    if (option === 'None') {
      onFieldChange('existingLoanTypes', current.includes('None') ? [] : ['None']);
      return;
    }
    const withoutNone = current.filter((item) => item !== 'None');
    const next = withoutNone.includes(option)
      ? withoutNone.filter((item) => item !== option)
      : [...withoutNone, option];
    onFieldChange('existingLoanTypes', next);
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5EDF7] pb-4">
        <h2 className="text-xl font-extrabold text-[#102B68]">
          Step 3: Employment &amp; Financial Details
        </h2>
        <p className="mt-1 text-sm text-[#52627E]">
          Provide honest declared figures. These details are reviewed manually
          and do not represent an automated approval decision.
        </p>
      </div>

      {/* Employment Type Selector */}
      <FormField
        id="customer-employment"
        label="Employment Type"
        required
        error={errors.employment}
      >
        <div
          id="customer-employment"
          role="radiogroup"
          aria-label="Employment Type"
          className="grid gap-3 sm:grid-cols-2"
        >
          {CUSTOMER_EMPLOYMENT_OPTIONS.map((type) => {
            const isSelected = formData.employment === type;
            const Icon =
              type === 'Salaried'
                ? Building2
                : type === 'Business owner'
                  ? Landmark
                  : type === 'Self-employed'
                    ? Briefcase
                    : UserCheck;

            return (
              <label
                key={type}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-all ${
                  isSelected
                    ? 'border-[#1558D6] bg-[#EDF6FF] ring-2 ring-[#1558D6]/20'
                    : 'border-[#E5EDF7] bg-white hover:border-[#C9DCFF]'
                }`}
              >
                <input
                  type="radio"
                  name="employment"
                  value={type}
                  checked={isSelected}
                  onChange={(e) => {
                    onFieldChange('employment', e.target.value);
                    onFieldBlur('employment');
                  }}
                  className="h-4 w-4 accent-[#1558D6]"
                />
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    isSelected
                      ? 'bg-[#1558D6] text-white'
                      : 'bg-[#F7FAFF] text-[#52627E]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-[#102B68]">{type}</span>
              </label>
            );
          })}
        </div>
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Company / Employer / Business Name */}
        <FormField
          id="customer-company"
          label={isBusinessOrSelf ? 'Business / Practice Name' : 'Employer / Company Name'}
          required
          hint="Enter manually (no third-party lookup)"
          error={errors.company}
        >
          <input
            id="customer-company"
            name="company"
            type="text"
            placeholder={
              isBusinessOrSelf
                ? 'e.g., Sri Lakshmi Traders'
                : 'Enter your full employer name'
            }
            value={formData.company}
            onChange={(e) => onFieldChange('company', e.target.value)}
            onBlur={() => onFieldBlur('company')}
            aria-invalid={Boolean(errors.company)}
            aria-describedby={errors.company ? 'customer-company-error' : undefined}
            className={getInputClasses(Boolean(errors.company))}
          />
        </FormField>

        {/* Work Location */}
        <FormField
          id="customer-workLocation"
          label="Work Location"
          required
          error={errors.workLocation}
        >
          <input
            id="customer-workLocation"
            name="workLocation"
            type="text"
            placeholder="City or work area"
            value={formData.workLocation}
            onChange={(e) => onFieldChange('workLocation', e.target.value)}
            onBlur={() => onFieldBlur('workLocation')}
            aria-invalid={Boolean(errors.workLocation)}
            aria-describedby={
              errors.workLocation ? 'customer-workLocation-error' : undefined
            }
            className={getInputClasses(Boolean(errors.workLocation))}
          />
        </FormField>

        {/* Monthly Take-Home Income */}
        <FormField
          id="customer-income"
          label="Monthly Take-Home Income (₹)"
          required
          hint={formData.income ? formatINR(formData.income, '') : 'Numeric INR'}
          error={errors.income}
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#52627E]">
              ₹
            </span>
            <input
              id="customer-income"
              name="income"
              type="text"
              inputMode="numeric"
              placeholder="e.g., 65000"
              value={formData.income}
              onChange={(e) => handleNumericChange('income', e.target.value)}
              onBlur={() => onFieldBlur('income')}
              aria-invalid={Boolean(errors.income)}
              aria-describedby={errors.income ? 'customer-income-error' : undefined}
              className={`tabular-nums pl-8 ${getInputClasses(Boolean(errors.income))}`}
            />
          </div>
        </FormField>

        {/* Work Experience */}
        <FormField
          id="customer-experience"
          label="Total Work / Business Vintage"
          required
          error={errors.experience}
        >
          <CustomSelect
            id="customer-experience"
            name="experience"
            value={formData.experience}
            options={WORK_EXPERIENCE_OPTIONS}
            placeholder="Select work / business vintage"
            hasError={Boolean(errors.experience)}
            onChange={(val) => {
              onFieldChange('experience', val);
              onFieldBlur('experience');
            }}
            onBlur={() => onFieldBlur('experience')}
          />
        </FormField>

        {/* Existing Monthly EMI */}
        <FormField
          id="customer-emi"
          label="Existing Monthly EMI Total (₹)"
          required
          hint="Enter 0 if none"
          error={errors.emi}
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#52627E]">
              ₹
            </span>
            <input
              id="customer-emi"
              name="emi"
              type="text"
              inputMode="numeric"
              placeholder="Enter 0 if none"
              value={formData.emi}
              onChange={(e) => handleNumericChange('emi', e.target.value)}
              onBlur={() => onFieldBlur('emi')}
              aria-invalid={Boolean(errors.emi)}
              aria-describedby={errors.emi ? 'customer-emi-error' : undefined}
              className={`tabular-nums pl-8 ${getInputClasses(Boolean(errors.emi))}`}
            />
          </div>
        </FormField>

        {/* Active Credit Cards */}
        <FormField
          id="customer-cards"
          label="Do you have active credit cards?"
          hint="Optional"
        >
          <CustomSelect
            id="customer-cards"
            name="hasActiveCreditCards"
            value={formData.hasActiveCreditCards}
            options={['Yes', 'No']}
            placeholder="Select Yes or No"
            onChange={(val) => onFieldChange('hasActiveCreditCards', val)}
          />
        </FormField>
      </div>

      {/* Requested Loan Amount */}
      <FormField
        id="customer-amount"
        label="Requested Loan Amount (₹1 Lakh to ₹20 Lakhs)"
        required
        hint={
          formData.amount
            ? formatINR(formData.amount, '')
            : `${formatINR(MIN_LOAN_AMOUNT)} – ${formatINR(MAX_LOAN_AMOUNT)}`
        }
        error={errors.amount}
      >
        <div className="space-y-3">
          <div
            className="grid grid-cols-4 gap-1.5 sm:grid-cols-8"
            role="group"
            aria-label="Quick loan amount options"
          >
            {LOAN_AMOUNT_PRESETS.map((preset) => {
              const isSelected = Number(formData.amount) === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    onFieldChange('amount', String(preset.value));
                    onFieldBlur('amount');
                  }}
                  className={`cursor-pointer rounded-lg border px-1 py-2 text-center text-xs whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'border-[#1558D6] bg-[#EDF6FF] font-extrabold text-[#1558D6]'
                      : 'border-[#E5EDF7] bg-white font-semibold text-[#102B68] hover:border-[#C9DCFF]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#52627E]">
              ₹
            </span>
            <input
              id="customer-amount"
              name="amount"
              type="text"
              inputMode="numeric"
              placeholder="Enter loan amount between 100000 and 2000000"
              value={formData.amount}
              onChange={(e) => handleNumericChange('amount', e.target.value)}
              onBlur={() => onFieldBlur('amount')}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'customer-amount-error' : undefined}
              className={`tabular-nums pl-8 ${getInputClasses(Boolean(errors.amount))}`}
            />
          </div>
        </div>
      </FormField>

      {/* Existing Loan Types */}
      <FormField
        id="customer-existingLoanTypes"
        label="Existing Loan Obligations (if any)"
        hint="Select all that apply"
      >
        <div className="flex flex-wrap gap-2">
          {EXISTING_LOAN_TYPE_OPTIONS.map((option) => {
            const selected = (formData.existingLoanTypes || []).includes(option);
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleExistingLoanType(option)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  selected
                    ? 'border-[#1558D6] bg-[#1558D6] text-white'
                    : 'border-[#d8e5f8] bg-white text-[#102B68] hover:bg-[#EDF6FF]'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#C9DCFF] bg-[#EDF6FF] px-4 py-3 text-xs text-[#172B4D]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1558D6]" aria-hidden="true" />
        <span>
          Never share bank passwords, card PINs, or banking OTPs. These declared
          figures are validated carefully before any referral assessment.
        </span>
      </div>
    </div>
  );
}
