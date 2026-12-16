import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { validateCustomerField } from '../../utils/enquiryValidation';
import Button from '../common/Button';
import FormField from './FormField';

export const getOtpDispatchMessage = (data, fallbackMobile = '') =>
  data?.deliveryMode === 'local_dev' || data?.deliveryMode === 'development_stub'
    ? 'Development OTP generated. Check your local backend terminal.'
    : `A 6-digit verification OTP has been dispatched to ${data?.mobileMasked || fallbackMobile}.`;

export default function Step1OtpVerification({
  initialMobile = '',
  purpose = 'customer_login',
  heading = 'Step 1: Verify Your Mobile Number',
  subheading = 'Enter your 10-digit Indian mobile number to receive a one-time password.',
  allowAuthenticatedSessionSkip = true,
  onVerified,
  onSkipNext,
}) {
  const { customer, isAuthenticated, sendOtp, verifyOtp, logoutCustomer } =
    useCustomerAuth();

  const [mobile, setMobile] = useState(() =>
    allowAuthenticatedSessionSkip
      ? customer?.mobile || initialMobile || ''
      : initialMobile || ''
  );
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [challengeMeta, setChallengeMeta] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [mobileError, setMobileError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const id = setTimeout(() => setResendCooldown((prev) => Math.max(prev - 1, 0)), 1000);
    return () => clearTimeout(id);
  }, [resendCooldown]);

  function handleMobileInput(rawValue) {
    const digits = rawValue.replace(/\D/g, '').slice(0, 10);
    setMobile(digits);
    if (mobileError) setMobileError(validateCustomerField('mobile', digits));
    if (statusError) setStatusError('');
  }

  function handleOtpInput(rawValue) {
    const digits = rawValue.replace(/\D/g, '').slice(0, 6);
    setOtpCode(digits);
    if (otpError) setOtpError('');
    if (statusError) setStatusError('');
  }

  async function handleSendOtp(event) {
    if (event) event.preventDefault();
    const validationErr = validateCustomerField('mobile', mobile);
    if (validationErr) {
      setMobileError(validationErr);
      return;
    }

    setMobileError('');
    setStatusError('');
    setStatusMessage('');
    setIsSending(true);

    try {
      const data = await sendOtp({ mobile, purpose });
      setOtpSent(true);
      setChallengeMeta(data);
      setResendCooldown(Number(data?.resendCooldownSeconds || 60));
      setOtpCode('');
      setStatusMessage(getOtpDispatchMessage(data, mobile));
    } catch (error) {
      if (error?.retryAfterSeconds) {
        setResendCooldown(Number(error.retryAfterSeconds));
      }
      setStatusError(
        error?.message ||
          'Unable to send verification OTP right now. Please try again shortly.'
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    if (!/^\d{6}$/.test(otpCode)) {
      setOtpError('Please enter the 6-digit numeric OTP.');
      return;
    }

    setOtpError('');
    setStatusError('');
    setIsVerifying(true);

    try {
      const verifiedCustomer = await verifyOtp({
        mobile,
        otp: otpCode,
        purpose,
      });
      setStatusMessage('Mobile number verified securely.');
      onVerified?.(verifiedCustomer);
    } catch (error) {
      if (
        error?.errorCode === 'OTP_MAX_ATTEMPTS' ||
        error?.errorCode === 'OTP_EXPIRED'
      ) {
        setOtpCode('');
      }
      setStatusError(
        error?.message || 'OTP verification failed. Please verify the code and try again.'
      );
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleSwitchMobile() {
    await logoutCustomer().catch(() => {});
    setOtpSent(false);
    setOtpCode('');
    setChallengeMeta(null);
    setResendCooldown(0);
    setStatusError('');
    setStatusMessage('');
  }

  if (allowAuthenticatedSessionSkip && isAuthenticated && customer?.mobileVerified) {
    return (
      <div className="space-y-6">
        <div className="border-b border-[#E5EDF7] pb-4">
          <h2 className="text-xl font-extrabold text-[#102B68]">{heading}</h2>
          <p className="mt-1 text-sm text-[#52627E]">
            Your Indian mobile number is verified via secure OTP session.
          </p>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-[#BCE6C6] bg-[#E9F8ED] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#17852E] text-white">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#17852E]">
                OTP Session Active
              </p>
              <p className="tabular-nums mt-0.5 text-lg font-extrabold text-[#102B68]">
                +91 {customer.mobile}
              </p>
              <p className="mt-0.5 text-xs text-[#52627E]">
                Verified mobile ownership links your enquiry, tracking, and
                requested documents securely.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSwitchMobile}
            className="shrink-0 cursor-pointer text-xs font-bold text-[#1558D6] hover:underline"
          >
            Use another number
          </button>
        </div>

        {onSkipNext && (
          <div className="flex justify-end">
            <Button type="button" size="lg" onClick={() => onSkipNext(customer)}>
              Continue to Personal Details
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5EDF7] pb-4">
        <h2 className="text-xl font-extrabold text-[#102B68]">{heading}</h2>
        <p className="mt-1 text-sm text-[#52627E]">{subheading}</p>
      </div>

      {statusError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-[#b42318]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{statusError}</span>
        </div>
      )}

      {statusMessage && !statusError && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#BCE6C6] bg-[#E9F8ED] px-4 py-3.5 text-sm font-medium text-[#136B24]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {!otpSent ? (
        <div className="space-y-5">
          <FormField
            id="otp-mobile"
            label="10-Digit Indian Mobile Number"
            required
            hint="We send a 6-digit verification code"
            error={mobileError}
          >
            <div className="flex">
              <span className="inline-flex items-center rounded-l-xl border border-r-0 border-[#d8e5f8] bg-[#EDF6FF] px-4 text-sm font-extrabold text-[#102B68] select-none">
                +91
              </span>
              <input
                id="otp-mobile"
                name="mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="9876543210"
                value={mobile}
                onChange={(e) => handleMobileInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendOtp();
                  }
                }}
                aria-invalid={Boolean(mobileError)}
                aria-describedby={mobileError ? 'otp-mobile-error' : undefined}
                className="tabular-nums w-full rounded-r-xl border border-[#d8e5f8] bg-white px-3.5 py-3 text-sm text-[#172B4D] placeholder:text-[#52627E] focus:border-[#1558D6] focus:outline-none focus:ring-3 focus:ring-[#1558D6]/15"
              />
            </div>
          </FormField>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-xs text-[#52627E]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1558D6]" aria-hidden="true" />
              OTPs are hashed on our server and expire automatically after 5 minutes.
            </p>
            <Button
              type="button"
              size="lg"
              variant="blue"
              isLoading={isSending}
              disabled={isSending}
              onClick={handleSendOtp}
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              {isSending ? 'Sending OTP...' : 'Send Verification OTP'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5EDF7] bg-[#F7FAFF] px-4 py-3 text-sm">
            <div>
              <span className="text-[#52627E]">Verifying mobile: </span>
              <strong className="tabular-nums text-[#102B68]">+91 {mobile}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpCode('');
                setStatusError('');
                setStatusMessage('');
              }}
              className="cursor-pointer text-xs font-bold text-[#1558D6] hover:underline"
            >
              Change mobile number
            </button>
          </div>

          <FormField
            id="otp-code"
            label="Enter 6-Digit Verification OTP"
            required
            hint={
              challengeMeta?.remainingResends !== undefined
                ? `${challengeMeta.remainingResends} resend(s) left in window`
                : 'Valid for 5 minutes'
            }
            error={otpError}
          >
            <input
              id="otp-code"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter 6-digit code"
              value={otpCode}
              onChange={(e) => handleOtpInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleVerifyOtp(e);
                }
              }}
              aria-invalid={Boolean(otpError)}
              aria-describedby={otpError ? 'otp-code-error' : undefined}
              className="tabular-nums w-full rounded-xl border border-[#d8e5f8] bg-white px-4 py-3 text-base font-bold tracking-[0.25em] text-[#102B68] placeholder:tracking-normal placeholder:font-normal placeholder:text-[#52627E] focus:border-[#1558D6] focus:outline-none focus:ring-3 focus:ring-[#1558D6]/15"
            />
          </FormField>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={resendCooldown > 0 || isSending}
              onClick={handleSendOtp}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#1558D6] disabled:cursor-not-allowed disabled:text-[#52627E]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {resendCooldown > 0
                ? `Resend available in ${resendCooldown}s`
                : 'Resend OTP'}
            </button>

            <Button
              type="button"
              size="lg"
              isLoading={isVerifying}
              disabled={isVerifying || otpCode.length !== 6}
              onClick={handleVerifyOtp}
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {isVerifying ? 'Verifying OTP...' : 'Verify OTP & Continue'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
