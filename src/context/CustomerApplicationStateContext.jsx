import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import { INITIAL_CUSTOMER_APPLICATION } from '../utils/enquiryValidation';
import { useCustomerAuth } from './CustomerAuthContext';

export const INITIAL_REVIEWED_POLICIES = Object.freeze({
  privacyPolicy: false,
  termsAndConditions: false,
});

const LEGAL_POLICY_PATHS = new Set([
  '/privacy-policy',
  '/terms-and-conditions',
  '/cookie-policy',
  '/acceptable-use',
]);

const createInitialApplicationState = () => ({
  hasActiveDraft: false,
  otpVerifiedInWizard: false,
  activeCustomerMobile: '',
  currentStep: 1,
  formData: { ...INITIAL_CUSTOMER_APPLICATION },
  errors: {},
  touched: {},
  reviewedPolicies: { ...INITIAL_REVIEWED_POLICIES },
  hasPendingFormReturn: false,
});

const NOOP_APPLICATION_STATE_CONTEXT = {
  applicationState: createInitialApplicationState(),
  saveApplicationState: () => {},
  markOtpVerifiedInWizard: () => {},
  markPolicyReviewed: () => {},
  markPendingFormReturn: () => {},
  resetApplicationState: () => {},
};

export const CustomerApplicationStateContext = createContext(
  NOOP_APPLICATION_STATE_CONTEXT
);

export function hasReviewedAnyLegalPolicy(reviewedPolicies) {
  return Boolean(
    reviewedPolicies?.privacyPolicy || reviewedPolicies?.termsAndConditions
  );
}

/**
 * In-memory React state holder for the multi-step customer loan enquiry wizard.
 * Preserves all entered form fields (including Step 4 PAN/CIBIL consent, Step 5
 * progress, and policy-review status) when navigating between `/apply` and
 * `/privacy-policy` or `/terms-and-conditions`, with zero web storage usage.
 */
export function CustomerApplicationStateProvider({ children }) {
  const { pathname } = useLocation();
  const { customer, isAuthenticated } = useCustomerAuth();
  const [applicationState, setApplicationState] = useState(
    createInitialApplicationState
  );

  const prevAuthRef = useRef(isAuthenticated);
  const prevMobileRef = useRef(customer?.mobile || '');

  const resetApplicationState = useCallback(() => {
    setApplicationState(createInitialApplicationState());
  }, []);

  // Reset form state if user explicitly logs out or switches to a different verified mobile
  useEffect(() => {
    const wasAuth = prevAuthRef.current;
    const prevMobile = prevMobileRef.current;
    const currentMobile = customer?.mobile || '';

    if (wasAuth && !isAuthenticated) {
      resetApplicationState();
    } else if (
      prevMobile &&
      currentMobile &&
      prevMobile !== currentMobile
    ) {
      resetApplicationState();
    }

    prevAuthRef.current = isAuthenticated;
    prevMobileRef.current = currentMobile;
  }, [isAuthenticated, customer?.mobile, resetApplicationState]);

  // Reset all in-memory form state when the user leaves `/apply` to any non-legal page
  // (e.g. cancels back to Landing Page `/`, navigates after submission, or opens Customer Portal)
  useEffect(() => {
    if (pathname !== '/apply' && !LEGAL_POLICY_PATHS.has(pathname)) {
      resetApplicationState();
    }
  }, [pathname, resetApplicationState]);

  const saveApplicationState = useCallback((snapshot) => {
    setApplicationState((prev) => ({
      ...prev,
      hasActiveDraft: true,
      otpVerifiedInWizard:
        snapshot.otpVerifiedInWizard ?? prev.otpVerifiedInWizard,
      activeCustomerMobile:
        snapshot.activeCustomerMobile ?? prev.activeCustomerMobile,
      currentStep: snapshot.currentStep ?? prev.currentStep,
      formData: snapshot.formData
        ? { ...snapshot.formData }
        : prev.formData,
      errors: snapshot.errors ? { ...snapshot.errors } : prev.errors,
      touched: snapshot.touched ? { ...snapshot.touched } : prev.touched,
      hasPendingFormReturn:
        snapshot.hasPendingFormReturn ?? prev.hasPendingFormReturn,
    }));
  }, []);

  const markOtpVerifiedInWizard = useCallback((verifiedMobile = '') => {
    setApplicationState((prev) => ({
      ...prev,
      otpVerifiedInWizard: true,
      activeCustomerMobile: verifiedMobile || prev.activeCustomerMobile,
    }));
  }, []);

  const markPolicyReviewed = useCallback((policyKey) => {
    if (
      policyKey !== 'privacyPolicy' &&
      policyKey !== 'termsAndConditions'
    ) {
      return;
    }
    setApplicationState((prev) => {
      if (prev.reviewedPolicies[policyKey]) return prev;
      return {
        ...prev,
        reviewedPolicies: {
          ...prev.reviewedPolicies,
          [policyKey]: true,
        },
      };
    });
  }, []);

  const markPendingFormReturn = useCallback((pending = true) => {
    setApplicationState((prev) =>
      prev.hasPendingFormReturn === pending
        ? prev
        : { ...prev, hasPendingFormReturn: Boolean(pending) }
    );
  }, []);

  const value = useMemo(
    () => ({
      applicationState,
      saveApplicationState,
      markOtpVerifiedInWizard,
      markPolicyReviewed,
      markPendingFormReturn,
      resetApplicationState,
    }),
    [
      applicationState,
      saveApplicationState,
      markOtpVerifiedInWizard,
      markPolicyReviewed,
      markPendingFormReturn,
      resetApplicationState,
    ]
  );

  return (
    <CustomerApplicationStateContext.Provider value={value}>
      {children}
    </CustomerApplicationStateContext.Provider>
  );
}

export function useCustomerApplicationState() {
  return (
    useContext(CustomerApplicationStateContext) || NOOP_APPLICATION_STATE_CONTEXT
  );
}
