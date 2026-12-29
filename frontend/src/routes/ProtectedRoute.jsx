import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  getProtectedRouteRedirect,
  getRoleFallbackPath,
  hasRequiredRole,
} from './accessControl.js';

export default function ProtectedRoute({ roles }) {
  const { isAuthenticated, user } = useAuth();
  const redirect = getProtectedRouteRedirect({ isAuthenticated, user });

  if (redirect) return <Navigate to={redirect} replace />;
  if (!hasRequiredRole(user, roles)) return <Navigate to={getRoleFallbackPath(user)} replace />;

  return <Outlet />;
}
