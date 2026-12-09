import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import { isCustomerPortalPathname } from '../constants/roles';

const NOOP_DEFAULT_CUSTOMER_CONTEXT = {
  customer: null,
  isAuthenticated: false,
  isCheckingAuth: false,
  sendOtp: async () => null,
  verifyOtp: async () => null,
  logoutCustomer: async () => {},
  checkCustomerSession: async () => null,
  setCustomerProfile: () => {},
};

export const CustomerAuthContext = createContext(NOOP_DEFAULT_CUSTOMER_CONTEXT);

/**
 * Isolated HttpOnly OTP session provider for verified customers.
 * Dynamically imports customerService/apiClient only when OTP actions or
 * `/customer/*` routes run so public landing pages never preload axios.
 */
export function CustomerAuthProvider({ children }) {
  const { pathname } = useLocation();
  const isProtectedCustomerPortal =
    isCustomerPortalPathname(pathname) && pathname !== '/customer/login';

  const [customer, setCustomer] = useState(null);
  const [hasChecked, setHasChecked] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => isProtectedCustomerPortal);

  const checkCustomerSession = useCallback(async () => {
    setIsCheckingAuth(true);
    try {
      const { getCustomerSession } = await import('../services/customerService');
      const profile = await getCustomerSession();
      setCustomer(profile);
      return profile;
    } catch {
      setCustomer(null);
      return null;
    } finally {
      setHasChecked(true);
      setIsCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    if (!isProtectedCustomerPortal || hasChecked || customer) {
      return;
    }
    checkCustomerSession();
  }, [isProtectedCustomerPortal, hasChecked, customer, checkCustomerSession]);

  const sendOtp = useCallback(async ({ mobile, purpose = 'customer_login' }) => {
    const { sendCustomerOtp } = await import('../services/customerService');
    return sendCustomerOtp({ mobile, purpose });
  }, []);

  const verifyOtp = useCallback(async ({ mobile, otp, purpose = 'customer_login' }) => {
    const { verifyCustomerOtp } = await import('../services/customerService');
    const verifiedCustomer = await verifyCustomerOtp({ mobile, otp, purpose });
    setCustomer(verifiedCustomer);
    setHasChecked(true);
    setIsCheckingAuth(false);
    return verifiedCustomer;
  }, []);

  const logoutCustomer = useCallback(async () => {
    try {
      const { logoutCustomerSession } = await import('../services/customerService');
      await logoutCustomerSession();
    } finally {
      setCustomer(null);
      setHasChecked(true);
    }
  }, []);

  const value = useMemo(
    () => ({
      customer,
      isAuthenticated: Boolean(customer?.mobileVerified),
      isCheckingAuth,
      sendOtp,
      verifyOtp,
      logoutCustomer,
      checkCustomerSession,
      setCustomerProfile: setCustomer,
    }),
    [
      customer,
      isCheckingAuth,
      sendOtp,
      verifyOtp,
      logoutCustomer,
      checkCustomerSession,
    ]
  );

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  return useContext(CustomerAuthContext) || NOOP_DEFAULT_CUSTOMER_CONTEXT;
}
