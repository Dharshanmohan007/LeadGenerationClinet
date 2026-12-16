import SeoHead from './components/common/SeoHead';
import { CustomerApplicationStateProvider } from './context/CustomerApplicationStateContext';
import { PrivacyConsentProvider } from './context/PrivacyConsentContext';
import { usePageTracking } from './hooks/usePageTracking';
import AppRoutes from './routes/AppRoutes';

function AppShell() {
  usePageTracking();
  return (
    <>
      <SeoHead />
      <AppRoutes />
    </>
  );
}

export default function App() {
  return (
    <PrivacyConsentProvider>
      <CustomerApplicationStateProvider>
        <AppShell />
      </CustomerApplicationStateProvider>
    </PrivacyConsentProvider>
  );
}
