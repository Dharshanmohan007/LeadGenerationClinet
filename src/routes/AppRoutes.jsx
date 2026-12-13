import { createElement, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Loader from '../components/common/Loader';
import NotFound from '../components/common/NotFound';
import PublicLayout from '../components/common/PublicLayout';
import HomePage from '../pages/customer/HomePage';
import { USER_ROLES } from '../constants/roles';
import CustomerProtectedRoute from './CustomerProtectedRoute';
import ProtectedRoute from './ProtectedRoute';
import PublicOnlyRoute from './PublicOnlyRoute';
import RoleBasedRoute from './RoleBasedRoute';

const lazyRouteLoaders = [];

function lazyRoute(loader) {
  let ResolvedComponent = null;
  const LazyComponent = lazy(loader);
  const RouteComponent = (props) =>
    ResolvedComponent
      ? createElement(ResolvedComponent, props)
      : createElement(LazyComponent, props);

  RouteComponent.preload = async () => {
    const mod = await loader();
    ResolvedComponent = mod.default;
    return mod;
  };

  lazyRouteLoaders.push(RouteComponent.preload);
  return RouteComponent;
}

export function preloadAppRoutes() {
  return Promise.all(lazyRouteLoaders.map((preload) => preload()));
}

// Secondary Customer Pages (lazy-loaded per route)
const ApplyPage = lazyRoute(() => import('../pages/customer/ApplyPage'));
const ApplicationSuccessPage = lazyRoute(
  () => import('../pages/customer/ApplicationSuccessPage')
);
const CustomerOtpLoginPage = lazyRoute(
  () => import('../pages/customer/CustomerOtpLoginPage')
);
const CustomerPortalPage = lazyRoute(
  () => import('../pages/customer/CustomerPortalPage')
);
const CustomerApplicationDetailPage = lazyRoute(
  () => import('../pages/customer/CustomerApplicationDetailPage')
);
const PrivacyPolicyPage = lazyRoute(
  () => import('../pages/customer/PrivacyPolicyPage')
);
const TermsPage = lazyRoute(
  () => import('../pages/customer/TermsPage')
);
const CookiePolicyPage = lazyRoute(
  () => import('../pages/customer/CookiePolicyPage')
);
const AccessibilityPage = lazyRoute(
  () => import('../pages/customer/AccessibilityPage')
);
const AcceptableUsePage = lazyRoute(
  () => import('../pages/customer/AcceptableUsePage')
);

// DSA Portal Pages (lazy-loaded per route)
const DsaLoginPage = lazyRoute(() => import('../pages/dsa/DsaLoginPage'));
const DsaSignupPage = lazyRoute(() => import('../pages/dsa/DsaSignupPage'));
const DsaForgotPasswordPage = lazyRoute(
  () => import('../pages/dsa/DsaForgotPasswordPage')
);
const DsaResetPasswordPage = lazyRoute(
  () => import('../pages/dsa/DsaResetPasswordPage')
);
const DsaDashboardPage = lazyRoute(() => import('../pages/dsa/DsaDashboardPage'));
const DsaWebsiteEnquiriesPage = lazyRoute(
  () => import('../pages/dsa/DsaWebsiteEnquiriesPage')
);
const DsaCibilEnquiriesPage = lazyRoute(
  () => import('../pages/dsa/DsaCibilEnquiriesPage')
);
const DsaBankRejectedEnquiriesPage = lazyRoute(
  () => import('../pages/dsa/DsaBankRejectedEnquiriesPage')
);
const DsaManualEnquiriesPage = lazyRoute(
  () => import('../pages/dsa/DsaManualEnquiriesPage')
);
const DsaDeletedEnquiriesPage = lazyRoute(
  () => import('../pages/dsa/DsaDeletedEnquiriesPage')
);
const DsaEnquiryDetailPage = lazyRoute(
  () => import('../pages/dsa/DsaEnquiryDetailPage')
);
const DsaNotificationsPage = lazyRoute(
  () => import('../pages/dsa/DsaNotificationsPage')
);
const DsaProfilePage = lazyRoute(() => import('../pages/dsa/DsaProfilePage'));

// Super Admin Portal Pages (lazy-loaded per route)
const SuperAdminLoginPage = lazyRoute(
  () => import('../pages/super-admin/SuperAdminLoginPage')
);
const SuperAdminDashboardPage = lazyRoute(
  () => import('../pages/super-admin/SuperAdminDashboardPage')
);
const SuperAdminAuditLogsPage = lazyRoute(
  () => import('../pages/super-admin/SuperAdminAuditLogsPage')
);
const SuperAdminLoginHistoryPage = lazyRoute(
  () => import('../pages/super-admin/SuperAdminLoginHistoryPage')
);
const SuperAdminEnquiriesPage = lazyRoute(
  () => import('../pages/super-admin/SuperAdminEnquiriesPage')
);
const SuperAdminAdminsPage = lazyRoute(
  () => import('../pages/super-admin/SuperAdminAdminsPage')
);
const SuperAdminProfilePage = lazyRoute(
  () => import('../pages/super-admin/SuperAdminProfilePage')
);

/**
 * Central route configuration for MUKTIVA across all three user roles:
 * 1. Customer (public routes)
 * 2. DSA Admin (protected, role === 'dsa')
 * 3. Super Admin (protected, role === 'super_admin')
 */
export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader fullScreen message="Loading page..." />}>
      <Routes>
        {/* Public Customer Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/apply" element={<ApplyPage />} />
          <Route
            path="/application-success"
            element={<ApplicationSuccessPage />}
          />
          <Route path="/customer/login" element={<CustomerOtpLoginPage />} />
          <Route element={<CustomerProtectedRoute />}>
            <Route path="/customer/portal" element={<CustomerPortalPage />} />
            <Route
              path="/customer/applications/:id"
              element={<CustomerApplicationDetailPage />}
            />
          </Route>
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-and-conditions" element={<TermsPage />} />
          <Route path="/cookie-policy" element={<CookiePolicyPage />} />
          <Route path="/accessibility" element={<AccessibilityPage />} />
          <Route path="/acceptable-use" element={<AcceptableUsePage />} />
        </Route>

        {/* Portal Auth Routes (accessible only when unauthenticated) */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/dsa/login" element={<DsaLoginPage />} />
          <Route path="/dsa/signup" element={<DsaSignupPage />} />
          <Route
            path="/dsa/forgot-password"
            element={<DsaForgotPasswordPage />}
          />
          <Route
            path="/dsa/reset-password/:token"
            element={<DsaResetPasswordPage />}
          />
          <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
        </Route>

        {/* Protected DSA Portal Routes */}
        <Route element={<ProtectedRoute loginPath="/dsa/login" />}>
          <Route
            element={
              <RoleBasedRoute
                allowedRoles={[USER_ROLES.DSA]}
                loginPath="/dsa/login"
              />
            }
          >
            <Route path="/dsa/dashboard" element={<DsaDashboardPage />} />
            <Route
              path="/dsa/enquiries"
              element={<Navigate to="/dsa/enquiries/website" replace />}
            />
            <Route
              path="/dsa/enquiries/website"
              element={<DsaWebsiteEnquiriesPage />}
            />
            <Route
              path="/dsa/enquiries/cibil"
              element={<DsaCibilEnquiriesPage />}
            />
            <Route
              path="/dsa/enquiries/bank-rejected"
              element={<DsaBankRejectedEnquiriesPage />}
            />
            <Route
              path="/dsa/enquiries/manual"
              element={<DsaManualEnquiriesPage />}
            />
            <Route
              path="/dsa/enquiries/deleted"
              element={<DsaDeletedEnquiriesPage />}
            />
            <Route
              path="/dsa/enquiries/:id"
              element={<DsaEnquiryDetailPage />}
            />
            <Route
              path="/dsa/notifications"
              element={<DsaNotificationsPage />}
            />
            <Route path="/dsa/profile" element={<DsaProfilePage />} />
          </Route>
        </Route>

        {/* Protected Super Admin Portal Routes */}
        <Route element={<ProtectedRoute loginPath="/super-admin/login" />}>
          <Route
            element={
              <RoleBasedRoute
                allowedRoles={[USER_ROLES.SUPER_ADMIN]}
                loginPath="/super-admin/login"
              />
            }
          >
            <Route
              path="/super-admin/dashboard"
              element={<SuperAdminDashboardPage />}
            />
            <Route
              path="/super-admin/audit-logs"
              element={<SuperAdminAuditLogsPage />}
            />
            <Route
              path="/super-admin/login-history"
              element={<SuperAdminLoginHistoryPage />}
            />
            <Route
              path="/super-admin/enquiries"
              element={<SuperAdminEnquiriesPage />}
            />
            <Route
              path="/super-admin/admins"
              element={<SuperAdminAdminsPage />}
            />
            <Route
              path="/super-admin/profile"
              element={<SuperAdminProfilePage />}
            />
          </Route>
        </Route>

        {/* 404 Fallback Route */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
