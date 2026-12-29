import { Router } from 'express';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import {
  authenticate,
  authorize,
  validateNumericId,
} from '../middlewares/authMiddleware.js';
import {
  Clinic,
  User,
  Role,
  CalendarRule,
  SystemSetting,
  AuditLog,
} from '../models/index.js';

const router = Router();
const admin = ['SYSTEM_ADMIN'];
const manager = ['CLINIC_MANAGER'];
const settingDefaults = {
  REMINDER_SEND_HOUR: '9',
  FOLLOW_UP_MAX_ATTEMPTS: '3',
  REMINDER_RETRY_LIMIT: '1',
  FOLLOW_UP_GENERATION_HOUR: '8',
};
const safeUserAttributes = ['id', 'email', 'role_id', 'clinic_id', 'is_active', 'must_change_password', 'created_at'];

const fail = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });
const sendError = (res, error) => {
  const status = error.statusCode || (error.name === 'SequelizeUniqueConstraintError' ? 409 : 500);
  return res.status(status).json({
    status: 'error',
    message: status < 500 ? error.message : 'An unexpected error occurred.',
  });
};
const validEmail = (value) => typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const makeTemporaryPassword = () => randomBytes(9).toString('base64url');

const auditFilters = (query = {}) => {
  const where = {};
  if (query.user_id) {
    if (!/^\d+$/.test(String(query.user_id))) throw fail('user_id must be numeric.');
    where.user_id = query.user_id;
  }
  if (query.action) where.action = String(query.action).slice(0, 60);
  const range = {};
  if (query.from) {
    const from = new Date(`${query.from}T00:00:00.000Z`);
    if (Number.isNaN(from.getTime())) throw fail('from must be a valid date.');
    range[Op.gte] = from;
  }
  if (query.to) {
    const to = new Date(`${query.to}T23:59:59.999Z`);
    if (Number.isNaN(to.getTime())) throw fail('to must be a valid date.');
    range[Op.lte] = to;
  }
  if (Object.keys(range).length) where.created_at = range;
  return where;
};

const writeAudit = (userId, action, entity, entityId, oldValue, newValue, transaction) =>
  AuditLog.create({
    user_id: userId,
    action,
    entity,
    entity_id: entityId ?? null,
    old_value: oldValue ?? null,
    new_value: newValue ?? null,
  }, transaction ? { transaction } : {});

router.use(authenticate);

// Platform administration. No endpoint in this router reads mother records.
router.get('/admin/clinics', authorize(...admin), async (req, res) => {
  try {
    const clinics = await Clinic.findAll({ order: [['name', 'ASC']] });
    return res.json({ status: 'success', data: clinics });
  } catch (error) { return sendError(res, error); }
});

router.post('/admin/clinics', authorize(...admin), async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const city = String(req.body?.city || '').trim();
    if (!name || name.length > 150 || !city || city.length > 100) throw fail('Clinic name and city are required.');
    const clinic = await Clinic.create({ name, city, is_active: true });
    await writeAudit(req.user.id, 'CREATE', 'CLINIC', clinic.id, null, { name, city, is_active: true });
    return res.status(201).json({ status: 'success', data: clinic });
  } catch (error) { return sendError(res, error); }
});

router.patch('/admin/clinics/:id', authorize(...admin), validateNumericId('id'), async (req, res) => {
  try {
    const clinic = await Clinic.findByPk(req.params.id);
    if (!clinic) throw fail('Clinic not found.', 404);
    const nextActive = req.body?.is_active;
    if (typeof nextActive !== 'boolean') throw fail('is_active must be a boolean.');

    const updatedClinic = await sequelize.transaction(async (transaction) => {
      const lockedClinic = await Clinic.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!lockedClinic) throw fail('Clinic not found.', 404);

      const oldValue = { is_active: lockedClinic.is_active };
      await lockedClinic.update({ is_active: nextActive }, { transaction });

      if (!nextActive) {
        await User.update(
          { is_active: false },
          { where: { clinic_id: lockedClinic.id }, transaction }
        );
      }

      await writeAudit(
        req.user.id,
        nextActive ? 'ACTIVATE' : 'DEACTIVATE',
        'CLINIC',
        lockedClinic.id,
        oldValue,
        { is_active: nextActive },
        transaction
      );

      return lockedClinic;
    });

    return res.json({ status: 'success', data: updatedClinic });
  } catch (error) { return sendError(res, error); }
});

router.get('/admin/users', authorize(...admin), async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: safeUserAttributes,
      include: [
        { model: Role, as: 'role', attributes: ['name'] },
        { model: Clinic, as: 'clinic', attributes: ['id', 'name'] },
      ],
      order: [['created_at', 'DESC']],
    });
    return res.json({ status: 'success', data: users });
  } catch (error) { return sendError(res, error); }
});

const createAccount = async ({ email, roleName, clinicId, actorId, entity }) => {
  if (!validEmail(email)) throw fail('A valid email address is required.');
  const role = await Role.findOne({ where: { name: roleName } });
  if (!role) throw fail(`Role ${roleName} is not configured. Run the role seed script first.`, 500);
  if (roleName === 'HEALTH_WORKER' || roleName === 'CLINIC_MANAGER') {
    if (!clinicId) throw fail('A clinic is required for this account.');
    const clinic = await Clinic.findByPk(clinicId);
    if (!clinic || !clinic.is_active) throw fail('The selected clinic does not exist or is inactive.', 404);
  } else if (clinicId) {
    throw fail('This account role must not be assigned to a clinic.');
  }
  const temporaryPassword = makeTemporaryPassword();
  const user = await User.create({
    role_id: role.id,
    clinic_id: clinicId || null,
    email: email.trim().toLowerCase(),
    password_hash: await bcrypt.hash(temporaryPassword, 12),
    is_active: true,
    must_change_password: true,
  });
  await writeAudit(actorId, 'CREATE', entity, user.id, null, {
    email: user.email, role: roleName, clinic_id: user.clinic_id, is_active: true,
  });
  return {
    user: { id: user.id, email: user.email, role: roleName, clinic_id: user.clinic_id, must_change_password: true },
    temporary_password: temporaryPassword,
  };
};

router.post('/admin/users', authorize(...admin), async (req, res) => {
  try {
    const roleName = String(req.body?.role || '').toUpperCase();
    if (!['CLINIC_MANAGER', 'NGO_OFFICER'].includes(roleName)) {
      throw fail('The system administrator can create CLINIC_MANAGER or NGO_OFFICER accounts only.');
    }
    const result = await createAccount({
      email: req.body?.email,
      roleName,
      clinicId: req.body?.clinic_id || null,
      actorId: req.user.id,
      entity: 'USER',
    });
    return res.status(201).json({ status: 'success', data: result });
  } catch (error) { return sendError(res, error); }
});

router.patch('/admin/users/:id', authorize(...admin), validateNumericId('id'), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, { include: [{ model: Role, as: 'role' }] });
    if (!user) throw fail('User not found.', 404);
    if (user.id === req.user.id) throw fail('You cannot deactivate your own administrator account.', 409);
    if (typeof req.body?.is_active !== 'boolean') throw fail('is_active must be a boolean.');
    const oldValue = { is_active: user.is_active };
    await user.update({ is_active: req.body.is_active });
    await writeAudit(req.user.id, req.body.is_active ? 'ACTIVATE' : 'DEACTIVATE', 'USER', user.id, oldValue, { is_active: user.is_active, role: user.role.name });
    return res.json({ status: 'success', data: { id: user.id, email: user.email, is_active: user.is_active } });
  } catch (error) { return sendError(res, error); }
});

router.get('/admin/calendar-rules', authorize(...admin), async (req, res) => {
  try {
    const rules = await CalendarRule.findAll({ order: [['visit_type', 'ASC'], ['offset_days', 'ASC']] });
    return res.json({ status: 'success', data: rules });
  } catch (error) { return sendError(res, error); }
});

const validateRule = (body) => {
  const visitType = String(body?.visit_type || '').toUpperCase();
  const anchor = String(body?.anchor || '').toUpperCase();
  const label = String(body?.label || '').trim();
  const offset = Number(body?.offset_days);
  if (!['ANTENATAL', 'POSTNATAL', 'IMMUNIZATION'].includes(visitType)) throw fail('Invalid visit_type.');
  if (!label || label.length > 80) throw fail('A rule label is required (maximum 80 characters).');
  if (!Number.isInteger(offset)) throw fail('offset_days must be an integer.');
  if (visitType === 'ANTENATAL') {
    const gestationalWeek = 40 + (offset / 7);
    if (offset % 7 !== 0 || gestationalWeek < 1 || gestationalWeek > 42) {
      throw fail('Antenatal timing must represent a whole gestational week between 1 and 42.');
    }
  } else if (offset < 0 || offset > 730) {
    throw fail('Postnatal and immunization timing must be between day 0 and day 730 after birth.');
  }
  const expectedAnchor = visitType === 'ANTENATAL' ? 'EDD' : 'DOB';
  if (anchor !== expectedAnchor) throw fail(`${visitType} rules must use the ${expectedAnchor} anchor.`);
  return { visit_type: visitType, anchor, label, offset_days: offset };
};

router.post('/admin/calendar-rules', authorize(...admin), async (req, res) => {
  try {
    const values = validateRule(req.body);
    const rule = await CalendarRule.create({ ...values, is_active: true });
    await writeAudit(req.user.id, 'CREATE', 'CALENDAR_RULE', rule.id, null, values);
    return res.status(201).json({ status: 'success', data: rule });
  } catch (error) { return sendError(res, error); }
});

router.patch('/admin/calendar-rules/:id', authorize(...admin), validateNumericId('id'), async (req, res) => {
  try {
    const rule = await CalendarRule.findByPk(req.params.id);
    if (!rule) throw fail('Calendar rule not found.', 404);
    const oldValue = { visit_type: rule.visit_type, label: rule.label, anchor: rule.anchor, offset_days: rule.offset_days, is_active: rule.is_active };
    const values = { ...validateRule({ ...rule.get({ plain: true }), ...req.body }) };
    if (req.body?.is_active !== undefined && typeof req.body.is_active !== 'boolean') throw fail('is_active must be a boolean.');
    if (req.body?.is_active !== undefined) values.is_active = req.body.is_active;
    await rule.update(values);
    await writeAudit(req.user.id, 'UPDATE', 'CALENDAR_RULE', rule.id, oldValue, values);
    return res.json({ status: 'success', data: rule });
  } catch (error) { return sendError(res, error); }
});

router.get('/admin/settings', authorize(...admin), async (req, res) => {
  try {
    const records = await SystemSetting.findAll({ order: [['setting_key', 'ASC']] });
    const data = { ...settingDefaults };
    for (const record of records) if (Object.hasOwn(settingDefaults, record.setting_key)) data[record.setting_key] = record.setting_value;
    return res.json({ status: 'success', data });
  } catch (error) { return sendError(res, error); }
});

router.patch('/admin/settings', authorize(...admin), async (req, res) => {
  try {
    const entries = Object.entries(req.body || {});
    if (!entries.length) throw fail('At least one setting is required.');
    const updated = {};
    for (const [key, raw] of entries) {
      if (!Object.hasOwn(settingDefaults, key)) throw fail(`Setting ${key} cannot be changed.`);
      const value = String(raw);
      const number = Number(value);
      const max = key === 'FOLLOW_UP_MAX_ATTEMPTS' ? 10 : key === 'REMINDER_RETRY_LIMIT' ? 5 : 23;
      const min = key === 'REMINDER_RETRY_LIMIT' || key.endsWith('_HOUR') ? 0 : 1;
      if (!Number.isInteger(number) || number < min || number > max) throw fail(`Invalid value for ${key}.`);
      const record = await SystemSetting.findOne({ where: { setting_key: key } });
      const oldValue = record?.setting_value ?? null;
      const saved = record
        ? await record.update({ setting_value: value, updated_by: req.user.id })
        : await SystemSetting.create({ setting_key: key, setting_value: value, updated_by: req.user.id });
      await writeAudit(req.user.id, 'UPDATE', 'SYSTEM_SETTING', saved.id, { [key]: oldValue }, { [key]: value });
      updated[key] = value;
    }
    return res.json({ status: 'success', data: updated });
  } catch (error) { return sendError(res, error); }
});

// Audit output intentionally excludes old_value/new_value and all patient fields.
router.get('/admin/audit-logs', authorize(...admin), async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const logs = await AuditLog.findAll({
      where: auditFilters(req.query),
      attributes: ['id', 'user_id', 'action', 'entity', 'entity_id', 'created_at'],
      include: [{ model: User, as: 'user', attributes: ['email'], required: false }],
      order: [['created_at', 'DESC']],
      limit,
    });
    return res.json({ status: 'success', data: logs });
  } catch (error) { return sendError(res, error); }
});

// Clinic managers can manage only HEALTH_WORKER accounts in their own clinic.
router.get('/staff', authorize(...manager), async (req, res) => {
  try {
    const role = await Role.findOne({ where: { name: 'HEALTH_WORKER' } });
    if (!role) throw fail('HEALTH_WORKER role is not configured.', 500);
    const users = await User.findAll({
      where: { clinic_id: req.user.clinicId, role_id: role.id },
      attributes: safeUserAttributes,
      order: [['created_at', 'DESC']],
    });
    return res.json({ status: 'success', data: users });
  } catch (error) { return sendError(res, error); }
});

router.post('/staff', authorize(...manager), async (req, res) => {
  try {
    const result = await createAccount({
      email: req.body?.email,
      roleName: 'HEALTH_WORKER',
      clinicId: req.user.clinicId,
      actorId: req.user.id,
      entity: 'STAFF_USER',
    });
    return res.status(201).json({ status: 'success', data: result });
  } catch (error) { return sendError(res, error); }
});

router.patch('/staff/:id', authorize(...manager), validateNumericId('id'), async (req, res) => {
  try {
    const workerRole = await Role.findOne({ where: { name: 'HEALTH_WORKER' } });
    const user = await User.findOne({
      where: { id: req.params.id, clinic_id: req.user.clinicId, role_id: workerRole?.id || -1 },
    });
    if (!user) throw fail('Staff account not found in your clinic.', 404);
    if (typeof req.body?.is_active !== 'boolean') throw fail('is_active must be a boolean.');
    const oldValue = { is_active: user.is_active };
    await user.update({ is_active: req.body.is_active });
    await writeAudit(req.user.id, req.body.is_active ? 'ACTIVATE' : 'DEACTIVATE', 'STAFF_USER', user.id, oldValue, { is_active: user.is_active });
    return res.json({ status: 'success', data: { id: user.id, email: user.email, is_active: user.is_active } });
  } catch (error) { return sendError(res, error); }
});

export default router;
