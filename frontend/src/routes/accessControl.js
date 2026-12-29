export function getProtectedRouteRedirect({ isAuthenticated, user }) {
  if (!isAuthenticated) return '/login';
  if (user?.must_change_password) return '/change-password';
  return null;
}

export function hasRequiredRole(user, roles) {
  return !roles || roles.length === 0 || roles.includes(user?.role);
}

export function getRoleFallbackPath(user) {
  return user?.role === 'SYSTEM_ADMIN' ? '/admin' : '/dashboard';
}
