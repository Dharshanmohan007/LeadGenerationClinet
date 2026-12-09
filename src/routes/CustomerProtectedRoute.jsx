import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Loader from '../components/common/Loader';
import { useCustomerAuth } from '../context/CustomerAuthContext';

export default function CustomerProtectedRoute() {
  const { isAuthenticated, isCheckingAuth } = useCustomerAuth();
  const location = useLocation();

  if (isCheckingAuth) {
    return <Loader label="Verifying your customer session..." fullScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/customer/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
