import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PageLoader from '../common/PageLoader';

/**
 * Wraps a route so it requires authentication. Pass `roles` to additionally
 * restrict access to specific roles (e.g. roles={['admin']}).
 * Unauthenticated users are redirected to /login with the original destination
 * preserved in location state, so login can send them back afterward.
 */
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
