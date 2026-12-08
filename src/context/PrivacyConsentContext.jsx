import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  acceptAdvertisingConsent,
  closeAdvertisingPreferences,
  getAdvertisingConsentSnapshot,
  getServerAdvertisingConsentSnapshot,
  hydrateAdvertisingConsent,
  openAdvertisingPreferences,
  rejectAdvertisingConsent,
  setAnalyticsPreference,
  subscribeAdvertisingConsent,
  withdrawAdvertisingConsent,
} from '../services/privacyConsent';

export const PrivacyConsentContext = createContext(null);

/**
 * Hydrates persisted advertising consent on startup and shares consent state and
 * controls across customer layouts, footer links, and routing analytics.
 */
export function PrivacyConsentProvider({ children }) {
  const snapshot = useSyncExternalStore(
    subscribeAdvertisingConsent,
    getAdvertisingConsentSnapshot,
    getServerAdvertisingConsentSnapshot
  );

  useEffect(() => {
    hydrateAdvertisingConsent();
  }, []);

  const value = useMemo(
    () => ({
      ...snapshot,
      acceptAdvertisingCookies: () => acceptAdvertisingConsent(),
      rejectAdvertisingCookies: () => rejectAdvertisingConsent(),
      withdrawAdvertisingConsent: () => withdrawAdvertisingConsent(),
      setAnalyticsEnabled: (enabled) => setAnalyticsPreference(enabled),
      openPreferences: () => openAdvertisingPreferences(),
      closePreferences: () => closeAdvertisingPreferences(),
    }),
    [snapshot]
  );

  return (
    <PrivacyConsentContext.Provider value={value}>
      {children}
    </PrivacyConsentContext.Provider>
  );
}

/**
 * Reads advertising consent state and actions cleanly inside components or hooks.
 * Falls back to the external consent store so routes rendered in isolation still work.
 */
export function usePrivacyConsent() {
  const contextValue = useContext(PrivacyConsentContext);
  const storeSnapshot = useSyncExternalStore(
    subscribeAdvertisingConsent,
    getAdvertisingConsentSnapshot,
    getServerAdvertisingConsentSnapshot
  );

  return useMemo(() => {
    if (contextValue) {
      return contextValue;
    }

    return {
      ...storeSnapshot,
      acceptAdvertisingCookies: () => acceptAdvertisingConsent(),
      rejectAdvertisingCookies: () => rejectAdvertisingConsent(),
      withdrawAdvertisingConsent: () => withdrawAdvertisingConsent(),
      setAnalyticsEnabled: (enabled) => setAnalyticsPreference(enabled),
      openPreferences: () => openAdvertisingPreferences(),
      closePreferences: () => closeAdvertisingPreferences(),
    };
  }, [contextValue, storeSnapshot]);
}
