import { lazy, Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { usePrivacyConsent } from '../../context/PrivacyConsentContext';
import Navbar from './Navbar';
import Footer from './Footer';

const AdvertisingConsentManager = lazy(() => import('./AdvertisingConsentManager'));

export default function PublicLayout() {
  const { pathname, hash } = useLocation();
  const { hasLoaded, decision, isPreferencesOpen } = usePrivacyConsent();
  const shouldRenderConsentUi =
    hasLoaded && (decision === null || isPreferencesOpen);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (hash) {
      const targetId = hash.replace('#', '');
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return (
    <div className="min-h-screen flex flex-col bg-lf-bg text-lf-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-lf-green-dark focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {shouldRenderConsentUi && (
        <Suspense fallback={null}>
          <AdvertisingConsentManager />
        </Suspense>
      )}
    </div>
  );
}
