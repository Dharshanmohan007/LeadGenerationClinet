import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { usePrivacyConsent } from '../context/PrivacyConsentContext';
import { useAuth } from './useAuth';
import {
  initializeAnalytics,
  sanitizeAnalyticsPath,
  trackPageView,
} from '../services/analytics';
import {
  hasMetaAdvertisingConsent,
  isPublicMetaRouteEligible,
  trackMetaPageView,
} from '../services/metaPixel';
import { USER_ROLES } from '../constants/roles';

const ROUTE_TITLE_MAP = {
  '/': 'MUKTIVA | Personal Loan Enquiry',
  '/apply': 'MUKTIVA | Apply for Personal Loan',
  '/application-success': 'MUKTIVA | Enquiry Submitted',
  '/customer/login': 'MUKTIVA | Customer Application Login',
  '/customer/portal': 'MUKTIVA | My Applications',
  '/customer/applications/:id': 'MUKTIVA | Track Application',
  '/privacy-policy': 'MUKTIVA | Privacy Policy',
  '/terms-and-conditions': 'MUKTIVA | Terms and Conditions',
  '/cookie-policy': 'MUKTIVA | Cookie Policy',
  '/accessibility': 'MUKTIVA | Accessibility Statement',
  '/acceptable-use': 'MUKTIVA | Acceptable Use & Copyright',
  '/dsa/login': 'MUKTIVA | DSA Partner Sign In',
  '/dsa/signup': 'MUKTIVA | DSA Partner Registration',
  '/dsa/forgot-password': 'MUKTIVA | DSA Forgot Password',
  '/dsa/reset-password/:token': 'MUKTIVA | DSA Reset Password',
  '/dsa/dashboard': 'MUKTIVA | DSA Dashboard',
  '/dsa/enquiries/website': 'MUKTIVA | Website Enquiries',
  '/dsa/enquiries/cibil': 'MUKTIVA | CIBIL Enquiries',
  '/dsa/enquiries/bank-rejected': 'MUKTIVA | Bank Rejected Enquiries',
  '/dsa/enquiries/manual': 'MUKTIVA | Manual Enquiry',
  '/dsa/enquiries/deleted': 'MUKTIVA | Deleted Enquiry',
  '/dsa/enquiries/:id': 'MUKTIVA | Enquiry Details',
  '/dsa/notifications': 'MUKTIVA | DSA Notifications',
  '/dsa/profile': 'MUKTIVA | DSA Profile & Settings',
  '/super-admin/login': 'MUKTIVA | Super Admin Sign In',
  '/super-admin/dashboard': 'MUKTIVA | Super Admin Dashboard',
  '/super-admin/audit-logs': 'MUKTIVA | Super Admin Audit Logs',
  '/super-admin/login-history': 'MUKTIVA | Super Admin Login History',
  '/super-admin/enquiries': 'MUKTIVA | Super Admin Enquiries',
  '/super-admin/admins': 'MUKTIVA | DSA & Admin Accounts',
  '/super-admin/profile': 'MUKTIVA | Super Admin Profile',
};

export function classifyRoute(pathname, search, authRole) {
  const sanitizedFull = sanitizeAnalyticsPath(pathname, search);
  const sanitizedPathOnly = sanitizedFull.split('?')[0];

  const isDsaAuthPage =
    sanitizedPathOnly === '/dsa/login' ||
    sanitizedPathOnly === '/dsa/signup' ||
    sanitizedPathOnly === '/dsa/forgot-password' ||
    sanitizedPathOnly.startsWith('/dsa/reset-password');
  const isSuperAdminAuthPage = sanitizedPathOnly === '/super-admin/login';
  const isCustomerAuthPage = sanitizedPathOnly === '/customer/login';

  const isDsaProtected =
    sanitizedPathOnly.startsWith('/dsa/') && !isDsaAuthPage;
  const isSuperAdminProtected =
    sanitizedPathOnly.startsWith('/super-admin/') && !isSuperAdminAuthPage;
  const isCustomerProtected =
    sanitizedPathOnly === '/customer/portal' ||
    sanitizedPathOnly.startsWith('/customer/applications/');

  if (isCustomerProtected) {
    return {
      sanitizedFull,
      title: ROUTE_TITLE_MAP[sanitizedPathOnly] || 'MUKTIVA | Customer Portal',
      pageCategory: 'customer_portal',
      userType: authRole || USER_ROLES.CUSTOMER,
      isProtected: true,
      allowedRoles: [USER_ROLES.CUSTOMER],
      isAdminDashboard: false,
    };
  }

  if (isCustomerAuthPage) {
    return {
      sanitizedFull,
      title: ROUTE_TITLE_MAP[sanitizedPathOnly] || 'MUKTIVA | Customer Login',
      pageCategory: 'customer_portal',
      userType: authRole || USER_ROLES.CUSTOMER,
      isProtected: false,
      allowedRoles: [],
      isAdminDashboard: false,
    };
  }

  if (isDsaProtected) {
    return {
      sanitizedFull,
      title: ROUTE_TITLE_MAP[sanitizedPathOnly] || 'MUKTIVA | DSA Portal',
      pageCategory: 'admin',
      userType: authRole || USER_ROLES.DSA,
      isProtected: true,
      allowedRoles: [USER_ROLES.DSA],
      isAdminDashboard: true,
    };
  }

  if (isSuperAdminProtected) {
    return {
      sanitizedFull,
      title: ROUTE_TITLE_MAP[sanitizedPathOnly] || 'MUKTIVA | Super Admin Portal',
      pageCategory: 'admin',
      userType: authRole || USER_ROLES.SUPER_ADMIN,
      isProtected: true,
      allowedRoles: [USER_ROLES.SUPER_ADMIN],
      isAdminDashboard: true,
    };
  }

  if (isDsaAuthPage || isSuperAdminAuthPage) {
    return {
      sanitizedFull,
      title: ROUTE_TITLE_MAP[sanitizedPathOnly] || 'MUKTIVA | Portal Sign In',
      pageCategory: 'admin',
      userType:
        authRole ||
        (isSuperAdminAuthPage ? USER_ROLES.SUPER_ADMIN : USER_ROLES.DSA),
      isProtected: false,
      allowedRoles: [],
      isAdminDashboard: false,
    };
  }

  return {
    sanitizedFull,
    title: ROUTE_TITLE_MAP[sanitizedPathOnly] || 'MUKTIVA | Personal Loan Enquiry',
    pageCategory: 'customer',
    userType: authRole || 'customer',
    isProtected: false,
    allowedRoles: [],
    isAdminDashboard: false,
  };
}

/**
 * Coordinates GA4 and consent-gated public Meta Pixel PageView dispatches
 * for a React Router navigation while excluding DSA and Super Admin portals.
 */
export function dispatchRoutePageTracking({
  pathname,
  search,
  role,
  isAuthenticated,
  isCheckingAuth,
  lastTrackedKeyRef,
  lastGaTrackedKeyRef,
  lastMetaTrackedKeyRef,
  advertisingConsentAccepted,
  trackGaPageViewFn = trackPageView,
  trackMetaPageViewFn = trackMetaPageView,
}) {
  const routeMeta = classifyRoute(pathname, search, role);

  if (routeMeta.isProtected) {
    if (isCheckingAuth || !isAuthenticated) {
      return false;
    }
    if (!routeMeta.allowedRoles.includes(role)) {
      return false;
    }
  }

  const sanitizedQuery = routeMeta.sanitizedFull.includes('?')
    ? routeMeta.sanitizedFull.split('?')[1]
    : '';
  const trackKey = `${pathname}|${sanitizedQuery}|${routeMeta.pageCategory}|${routeMeta.isAdminDashboard}`;

  const gaRef = lastGaTrackedKeyRef || lastTrackedKeyRef;
  let dispatchedAny = false;

  if (!gaRef || gaRef.current !== trackKey) {
    if (gaRef) {
      gaRef.current = trackKey;
    }
    trackGaPageViewFn({
      path: pathname,
      search,
      title: routeMeta.title,
      pageCategory: routeMeta.pageCategory,
      userType: routeMeta.userType,
      isAdminDashboard: routeMeta.isAdminDashboard,
    });
    dispatchedAny = true;
  }

  const consentActive =
    typeof advertisingConsentAccepted === 'boolean'
      ? advertisingConsentAccepted
      : hasMetaAdvertisingConsent();

  if (!consentActive) {
    if (lastMetaTrackedKeyRef) {
      lastMetaTrackedKeyRef.current = '';
    }
    return dispatchedAny;
  }

  if (
    !routeMeta.isProtected &&
    isPublicMetaRouteEligible({
      path: pathname,
      search,
      pageCategory: routeMeta.pageCategory,
    })
  ) {
    const sanitizedPathOnly = routeMeta.sanitizedFull.split('?')[0];
    const metaKey = `${sanitizedPathOnly}|${routeMeta.pageCategory}`;

    if (!lastMetaTrackedKeyRef || lastMetaTrackedKeyRef.current !== metaKey) {
      if (lastMetaTrackedKeyRef) {
        lastMetaTrackedKeyRef.current = metaKey;
      }
      trackMetaPageViewFn({
        path: pathname,
        search,
        pageCategory: routeMeta.pageCategory,
      });
      dispatchedAny = true;
    }
  }

  return dispatchedAny;
}

/**
 * Automatically tracks initial and subsequent React Router page visits
 * without duplicate dispatches and without tracking unauthenticated bounces
 * from protected DSA / Super Admin routes.
 */
export function usePageTracking() {
  const location = useLocation();
  const { role, isAuthenticated, isCheckingAuth } = useAuth();
  const { isAccepted: isAdvertisingConsentAccepted } = usePrivacyConsent();
  const lastGaTrackedKeyRef = useRef('');
  const lastMetaTrackedKeyRef = useRef('');

  useEffect(() => {
    initializeAnalytics();
  }, []);

  useEffect(() => {
    dispatchRoutePageTracking({
      pathname: location.pathname,
      search: location.search,
      role,
      isAuthenticated,
      isCheckingAuth,
      lastGaTrackedKeyRef,
      lastMetaTrackedKeyRef,
      advertisingConsentAccepted: isAdvertisingConsentAccepted,
    });
  }, [
    location.pathname,
    location.search,
    role,
    isAuthenticated,
    isCheckingAuth,
    isAdvertisingConsentAccepted,
  ]);
}
