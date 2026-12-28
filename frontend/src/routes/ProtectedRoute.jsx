import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ roles }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.must_change_password) return <Navigate to="/change-password" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to={user?.role === 'SYSTEM_ADMIN' ? '/admin' : '/dashboard'} replace />;
  return <Outlet />;
}
