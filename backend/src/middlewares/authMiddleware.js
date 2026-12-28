import jwt from 'jsonwebtoken';
import { User, Role, Clinic } from '../models/index.js';

export const authenticate = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ status: 'error', message: 'Authentication token is required.' });
  try {
    if (!process.env.JWT_SECRET) return next(new Error('JWT configuration is missing.'));
    const decoded = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, { include: [
      { model: Role, as: 'role', attributes: ['id', 'name'] },
      { model: Clinic, as: 'clinic', attributes: ['id', 'is_active'], required: false },
    ] });
    if (!user) return res.status(401).json({ status: 'error', message: 'Invalid or expired authentication token.' });
    if (!user.is_active) return res.status(403).json({ status: 'error', message: 'This account is inactive.' });
    if (user.clinic_id && (!user.clinic || !user.clinic.is_active)) return res.status(403).json({ status: 'error', message: 'This clinic is inactive.' });
    const changePasswordRequest = req.method === 'POST' && req.originalUrl.split('?')[0] === '/api/auth/change-password';
    if (user.locked_until && new Date(user.locked_until) > new Date() && !changePasswordRequest) return res.status(423).json({ status: 'error', message: 'Account temporarily locked. Try again later.' });
    if (user.must_change_password && !changePasswordRequest) {
      return res.status(403).json({ status: 'error', message: 'You must change your password before accessing this resource.' });
    }
    req.user = { ...decoded, id: user.id, role: user.role.name, clinicId: user.clinic_id, mustChangePassword: user.must_change_password };
    return next();
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) return res.status(401).json({ status: 'error', message: 'Invalid or expired authentication token.' });
    return next(error);
  }
};

export const validateNumericId = (name) => (req, res, next) => {
  const value = req.params[name];
  if (typeof value !== 'string' || !/^\d+$/.test(value) || value === '0') return res.status(400).json({ status: 'error', message: `The ${name} parameter must be a valid numeric identifier.` });
  return next();
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ status: 'error', message: 'Authentication required.' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ status: 'error', message: 'You are not authorized to access this resource.' });
  next();
};

export const authorizeClinic = (getClinicId) => async (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ status: 'error', message: 'Authentication required.' });
    if (req.user.role === 'SYSTEM_ADMIN') return res.status(403).json({ status: 'error', message: 'Access to clinic resources is forbidden.' });
    const clinicId = await getClinicId(req);
    if (!clinicId) return res.status(404).json({ status: 'error', message: 'Resource not found.' });
    if (Number(req.user.clinicId) !== Number(clinicId)) return res.status(403).json({ status: 'error', message: 'You cannot access resources from another clinic.' });
    next();
  } catch (error) { next(error); }
};