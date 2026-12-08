import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import { isPortalPathname, USER_ROLES } from '../constants/roles';
import { trackLogin, trackLogout } from '../services/analytics';
import { registerUnauthorizedHandler } from '../services/sessionEvents';

export const AuthContext = createContext(null);

/**
 * Provides authentication state and session actions across the application.
 *
 * SECURITY & PERFORMANCE DESIGN:
 * - Never fakes authentication or hardcodes login success.
 * - Does not persist sensitive credentials or tokens in localStorage.
 * - Defers loading authService/axios and calling GET /api/auth/me until a DSA or
 *   Super Admin portal route is visited so public pages avoid unused JS and 401 noise.
 * - Subscribes to 401 responses from apiClient to handle expired sessions cleanly.
 */
export function AuthProvider({ children }) {
  const { pathname } = useLocation();
  const isPortalPath = isPortalPathname(pathname);
  const isSessionCheckEnabled =
    import.meta.env.VITE_ENABLE_AUTH_SESSION_CHECK === 'true';

  const [user, setUser] = useState(null);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(
    () => isPortalPath && isSessionCheckEnabled
  );
  const [sessionExpired, setSessionExpired] = useState(false);
  const userRoleRef = useRef(null);

  useEffect(() => {
    userRoleRef.current = user?.role ?? null;
  }, [user]);

  const checkSession = useCallback(async () => {
    if (!isSessionCheckEnabled) {
      setUser(null);
      setHasCheckedSession(true);
      setIsCheckingAuth(false);
      return;
    }

    setIsCheckingAuth(true);
    try {
      const { getCurrentSession } = await import('../services/authService');
      const currentUser = await getCurrentSession();
      setUser(currentUser);
      setSessionExpired(false);
    } catch (error) {
      if (import.meta.env?.DEV && error?.status !== 401) {
        console.warn('[AuthContext] Session verification failed:', {
          status: error?.status ?? null,
          category: error?.category ?? null,
        });
      }
      setUser(null);
    } finally {
      setHasCheckedSession(true);
      setIsCheckingAuth(false);
    }
  }, [isSessionCheckEnabled]);

  useEffect(() => {
    if (!isPortalPath || hasCheckedSession) {
      return;
    }
    checkSession();
  }, [isPortalPath, hasCheckedSession, checkSession]);

  useEffect(() => {
    // Clear active user and flag expired session whenever apiClient catches a 401.
    const unregister = registerUnauthorizedHandler(() => {
      setUser((prevUser) => {
        if (prevUser !== null) {
          setSessionExpired(true);
        }
        return null;
      });
    });

    return unregister;
  }, []);

  const loginDsa = useCallback(async (credentials) => {
    setSessionExpired(false);
    const { loginDsa: loginDsaApi } = await import('../services/authService');
    const authenticatedUser = await loginDsaApi(credentials);
    setUser(authenticatedUser);
    setHasCheckedSession(true);
    trackLogin({ userType: USER_ROLES.DSA, method: 'email_password' });
    return authenticatedUser;
  }, []);

  const loginSuperAdmin = useCallback(async (credentials) => {
    setSessionExpired(false);
    const { loginSuperAdmin: loginSuperAdminApi } = await import(
      '../services/authService'
    );
    const authenticatedUser = await loginSuperAdminApi(credentials);
    setUser(authenticatedUser);
    setHasCheckedSession(true);
    trackLogin({ userType: USER_ROLES.SUPER_ADMIN, method: 'email_password' });
    return authenticatedUser;
  }, []);

  const logout = useCallback(async () => {
    const activeRole = userRoleRef.current;
    const { logoutSession } = await import('../services/authService');
    await logoutSession();
    setUser(null);
    setSessionExpired(false);
    if (activeRole) {
      trackLogout({ userType: activeRole });
    }
  }, []);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  const effectiveIsCheckingAuth =
    isCheckingAuth || (isPortalPath && isSessionCheckEnabled && !hasCheckedSession);

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(user),
      isCheckingAuth: effectiveIsCheckingAuth,
      sessionExpired,
      isDsa: user?.role === USER_ROLES.DSA,
      isSuperAdmin: user?.role === USER_ROLES.SUPER_ADMIN,
      loginDsa,
      loginSuperAdmin,
      logout,
      checkSession,
      clearSessionExpired,
    }),
    [
      user,
      effectiveIsCheckingAuth,
      sessionExpired,
      loginDsa,
      loginSuperAdmin,
      logout,
      checkSession,
      clearSessionExpired,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
