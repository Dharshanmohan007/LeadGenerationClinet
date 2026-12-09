import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import Step1OtpVerification from '../../components/enquiry/Step1OtpVerification';
import { useCustomerAuth } from '../../context/CustomerAuthContext';

export default function CustomerOtpLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useCustomerAuth();

  const targetPath = location.state?.from || '/customer/portal';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(targetPath, { replace: true });
    }
  }, [isAuthenticated, navigate, targetPath]);

  return (
    <div className="bg-[#F5F8FD] py-12 sm:py-16">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C9DCFF] bg-white px-4 py-1.5 text-xs font-extrabold text-[#102B68] shadow-[0_4px_12px_rgba(25,63,125,0.04)]">
            <ShieldCheck className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
            Customer Portal Access
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#102B68] sm:text-3xl">
            Track Your Loan Application &amp; Documents
          </h1>
          <p className="mt-2 text-sm text-[#52627E] sm:text-base">
            Sign in securely using the Indian mobile number linked to your
            MUKTIVA loan enquiry.
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E7EDF6] bg-white p-6 shadow-[0_12px_32px_rgba(25,63,125,0.06)] sm:p-8">
          <Step1OtpVerification
            purpose="customer_login"
            heading="Sign In With Mobile OTP"
            subheading="Enter the 10-digit mobile number you used when submitting your enquiry."
            onVerified={() => navigate(targetPath, { replace: true })}
            onSkipNext={() => navigate(targetPath, { replace: true })}
          />

          <p className="mt-6 flex items-start gap-2 border-t border-[#E5EDF7] pt-4 text-xs text-[#52627E]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#17852E]" aria-hidden="true" />
            For your security, customer sessions only display applications and
            document requests linked to your OTP-verified mobile number.
          </p>
        </div>
      </div>
    </div>
  );
}
