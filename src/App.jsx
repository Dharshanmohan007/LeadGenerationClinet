import { usePageTracking } from './hooks/usePageTracking';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  usePageTracking();
  return <AppRoutes />;
}
