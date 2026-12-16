import { ArrowLeft, CheckCircle2, FileText } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCustomerApplicationState } from '../../context/CustomerApplicationStateContext';
import Button from './Button';

function getSiblingPolicyLink(pathname) {
  if (pathname === '/privacy-policy') {
    return { to: '/terms-and-conditions', label: 'Read Terms and Conditions' };
  }
  if (pathname === '/terms-and-conditions') {
    return { to: '/privacy-policy', label: 'Read Privacy Policy' };
  }
  return null;
}

/**
 * Renders top or bottom navigation returning cleanly to the `/apply` final review
 * step when a customer opened the policy from the application form, or Home otherwise.
 */
export function PolicyTopBackButton({ returnTo = '/apply' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { applicationState } = useCustomerApplicationState();

  const cameFromForm = Boolean(
    location.state?.fromApplyForm || applicationState?.hasPendingFormReturn
  );
  const siblingPolicy = getSiblingPolicyLink(location.pathname);

  if (cameFromForm) {
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate(returnTo)}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Application Form
        </Button>

        {siblingPolicy && (
          <Link
            to={siblingPolicy.to}
            state={{ fromApplyForm: true }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1558D6] underline hover:text-[#102B68] sm:text-sm"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            {siblingPolicy.label}
          </Link>
        )}
      </div>
    );
  }

  return (
    <Button to="/" variant="ghost" size="sm" className="mb-6 -ml-2">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to Home
    </Button>
  );
}

export function PolicyBottomReturnBanner({ policyName = 'Policy', returnTo = '/apply' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { applicationState } = useCustomerApplicationState();

  const cameFromForm = Boolean(
    location.state?.fromApplyForm || applicationState?.hasPendingFormReturn
  );
  const siblingPolicy = getSiblingPolicyLink(location.pathname);

  if (!cameFromForm) return null;

  return (
    <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#BCE6C6] bg-[#E9F8ED] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex items-start gap-3">
        <CheckCircle2
          className="mt-0.5 h-5 w-5 shrink-0 text-[#17852E]"
          aria-hidden="true"
        />
        <div className="text-xs leading-relaxed text-[#136B24] sm:text-sm">
          <p className="font-extrabold text-[#102B68]">
            {policyName} Reviewed
          </p>
          <p>
            Your filled application details are preserved. Return to Step 5 to check the consent box and submit your enquiry.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        {siblingPolicy && (
          <Link
            to={siblingPolicy.to}
            state={{ fromApplyForm: true }}
            className="text-xs font-bold text-[#1558D6] underline hover:text-[#102B68]"
          >
            {siblingPolicy.label}
          </Link>
        )}
        <Button
          type="button"
          size="md"
          onClick={() => navigate(returnTo)}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Final Form
        </Button>
      </div>
    </div>
  );
}
