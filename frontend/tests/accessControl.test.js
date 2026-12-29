import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getProtectedRouteRedirect,
  getRoleFallbackPath,
  hasRequiredRole,
} from '../src/routes/accessControl.js';

test('unauthenticated users are redirected to login', () => {
  assert.equal(getProtectedRouteRedirect({ isAuthenticated: false, user: null }), '/login');
});

test('authenticated users who must change password are redirected before protected pages', () => {
  assert.equal(
    getProtectedRouteRedirect({ isAuthenticated: true, user: { role: 'HEALTH_WORKER', must_change_password: true } }),
    '/change-password',
  );
});

test('authenticated users without a forced password change can continue', () => {
  assert.equal(
    getProtectedRouteRedirect({ isAuthenticated: true, user: { role: 'HEALTH_WORKER', must_change_password: false } }),
    null,
  );
});

test('route access is limited to the required MVP roles', () => {
  assert.equal(hasRequiredRole({ role: 'HEALTH_WORKER' }, ['HEALTH_WORKER']), true);
  assert.equal(hasRequiredRole({ role: 'CLINIC_MANAGER' }, ['HEALTH_WORKER']), false);
  assert.equal(hasRequiredRole({ role: 'SYSTEM_ADMIN' }, ['HEALTH_WORKER']), false);
});

test('routes without a role restriction remain accessible to authenticated roles', () => {
  assert.equal(hasRequiredRole({ role: 'CLINIC_MANAGER' }, undefined), true);
});

test('role mismatch redirects each user to the appropriate workspace', () => {
  assert.equal(getRoleFallbackPath({ role: 'SYSTEM_ADMIN' }), '/admin');
  assert.equal(getRoleFallbackPath({ role: 'HEALTH_WORKER' }), '/dashboard');
  assert.equal(getRoleFallbackPath({ role: 'CLINIC_MANAGER' }), '/dashboard');
});
