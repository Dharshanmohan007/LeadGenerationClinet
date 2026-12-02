import { PrivacyConsentProvider } from './context/PrivacyConsentContext';
import { usePageTracking } from './hooks/usePageTracking';
import AppRoutes from './routes/AppRoutes';

function AppShell() {
  usePageTracking();
  return <AppRoutes />;
}

export default function App() {
  return (
    <PrivacyConsentProvider>
      <AppShell />
    </PrivacyConsentProvider>
  );
}
