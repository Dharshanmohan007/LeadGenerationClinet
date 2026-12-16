import { ShieldCheck } from 'lucide-react';
import {
  LOAN_PURPOSE_OPTIONS,
  PRODUCT_TYPE_OPTIONS,
} from '../../utils/enquiryValidation';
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

export default function Step2PersonalDetails({
  formData,
  verifiedMobile,
  errors,
  onFieldChange,
  onFieldBlur,
}) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5EDF7] pb-4">
        <h2 className="text-xl font-extrabold text-[#102B68]">
          Step 2: Personal Details &amp; Loan Type
        </h2>
        <p className="mt-1 text-sm text-[#52627E]">
          Tell us who you are and which loan option you want to explore.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Full Legal Name */}
        <div className="sm:col-span-2">
          <FormField
            id="customer-name"
            label="Full Legal Name"
            required
            hint="As per official documents"
            error={errors.name}
          >
            <input
              id="customer-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full legal name"
              value={formData.name}
              onChange={(e) => onFieldChange('name', e.target.value)}
              onBlur={() => onFieldBlur('name')}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'customer-name-error' : undefined}
              className={getInputClasses(Boolean(errors.name))}
            />
          </FormField>
        </div>

        {/* Verified Mobile Read-only + Email */}
        <div>
          <FormField
            id="customer-verified-mobile"
            label="Verified Mobile Number"
            hint="Confirmed via OTP"
          >
            <div
              id="customer-verified-mobile"
              className="flex items-center justify-between rounded-xl border border-[#BCE6C6] bg-[#E9F8ED] px-3.5 py-3 text-sm font-extrabold text-[#102B68]"
            >
              <span className="tabular-nums">+91 {verifiedMobile || formData.mobile}</span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#17852E]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Verified
              </span>
            </div>
          </FormField>
        </div>

        <div>
          <FormField
            id="customer-email"
            label="Email Address"
            required
            error={errors.email}
          >
            <input
              id="customer-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={formData.email}
              onChange={(e) => onFieldChange('email', e.target.value)}
              onBlur={() => onFieldBlur('email')}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'customer-email-error' : undefined}
              className={getInputClasses(Boolean(errors.email))}
            />
          </FormField>
        </div>

        {/* City & PIN code */}
        <div>
          <FormField id="customer-city" label="City" required error={errors.city}>
            <input
              id="customer-city"
              name="city"
              type="text"
              autoComplete="address-level2"
              placeholder="e.g., Bengaluru"
              value={formData.city}
              onChange={(e) => onFieldChange('city', e.target.value)}
              onBlur={() => onFieldBlur('city')}
              aria-invalid={Boolean(errors.city)}
              aria-describedby={errors.city ? 'customer-city-error' : undefined}
              className={getInputClasses(Boolean(errors.city))}
            />
          </FormField>
        </div>

        <div>
          <FormField
            id="customer-pincode"
            label="6-Digit PIN Code"
            required
            error={errors.pincode}
          >
            <input
              id="customer-pincode"
              name="pincode"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              placeholder="e.g., 560001"
              value={formData.pincode}
              onChange={(e) =>
                onFieldChange('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              onBlur={() => onFieldBlur('pincode')}
              aria-invalid={Boolean(errors.pincode)}
              aria-describedby={errors.pincode ? 'customer-pincode-error' : undefined}
              className={`tabular-nums ${getInputClasses(Boolean(errors.pincode))}`}
            />
          </FormField>
        </div>

        {/* Loan Product & Purpose */}
        <div>
          <FormField
            id="customer-productType"
            label="Loan Product / Solution"
            required
            error={errors.productType}
          >
            <CustomSelect
              id="customer-productType"
              name="productType"
              value={formData.productType}
              options={PRODUCT_TYPE_OPTIONS}
              placeholder="Select loan product"
              hasError={Boolean(errors.productType)}
              onChange={(val) => {
                onFieldChange('productType', val);
                onFieldBlur('productType');
              }}
              onBlur={() => onFieldBlur('productType')}
            />
          </FormField>
        </div>

        <div>
          <FormField
            id="customer-purpose"
            label="Loan Purpose"
            required
            error={errors.purpose}
          >
            <CustomSelect
              id="customer-purpose"
              name="purpose"
              value={formData.purpose}
              options={LOAN_PURPOSE_OPTIONS}
              placeholder="Select loan purpose"
              hasError={Boolean(errors.purpose)}
              onChange={(val) => {
                onFieldChange('purpose', val);
                onFieldBlur('purpose');
              }}
              onBlur={() => onFieldBlur('purpose')}
            />
          </FormField>
        </div>
      </div>
    </div>
  );
}
