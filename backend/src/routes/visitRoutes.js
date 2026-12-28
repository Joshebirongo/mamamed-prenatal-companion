import { Router } from 'express';
import { Op } from 'sequelize';

import {
  authenticate,
  authorize,
  authorizeClinic,
  validateNumericId,
} from '../middlewares/authMiddleware.js';
import { Mother, Visit, User, AuditLog } from '../models/index.js';
import { processClinicReminders, listClinicReminderLog } from '../services/reminderService.js';
import {
  listClinicFollowUps,
  recordFollowUpAttempt,
  listClinicVisitsToConfirm,
  listNotReachedFollowUps,
} from '../services/followUpService.js';
import {
  listMotherVisits,
  getClinicVisit,
  changeVisitStatus,
  postponeClinicVisit,
} from '../services/calendarService.js';

const router = Router();

const staff = ['HEALTH_WORKER', 'CLINIC_MANAGER'];
const worker = ['HEALTH_WORKER'];

const clinicGuard = authorizeClinic(async (req) => {
  const visit = await Visit.findByPk(req.params.id, {
    include: [
      {
        model: Mother,
        as: 'mother',
        attributes: ['clinic_id'],
      },
    ],
  });

  return visit?.mother?.clinic_id ?? null;
});

const sendError = (res, error) =>
  res.status(error.statusCode || 500).json({
    status: 'error',
    message: (error.statusCode || 500) < 500 ? (error.message || 'Request could not be processed.') : 'An unexpected error occurred.',
  });

router.use(authenticate, authorize(...staff));


router.get('/reminders', async (req, res) => {
  try {
    const reminders = await listClinicReminderLog(req.user.clinicId, req.query.limit, req.query);
    await AuditLog.create({ user_id: req.user.id, action: 'VIEW_REMINDER_LOG', entity: 'REMINDER_LOG' });
    return res.json({ status: 'success', data: reminders });
  } catch (error) { return sendError(res, error); }
});

router.get('/audit-logs', authorize('CLINIC_MANAGER'), async (req, res) => {
  try {
    const staff = await User.findAll({
      where: { clinic_id: req.user.clinicId },
      attributes: ['id'],
    });
    const userIds = staff.map((person) => person.id);
    if (req.query.user_id && !/^\\d+$/.test(String(req.query.user_id))) {
      return res.status(400).json({ status: 'error', message: 'user_id must be numeric.' });
    }
    const scopedIds = req.query.user_id
      ? userIds.filter((id) => Number(id) === Number(req.query.user_id))
      : userIds;
    const where = { user_id: { [Op.in]: scopedIds } };
    if (req.query.action) where.action = String(req.query.action).slice(0, 60);
    const dateRange = {};
    if (req.query.from) {
      const from = new Date(`${req.query.from}T00:00:00.000Z`);
      if (Number.isNaN(from.getTime())) return res.status(400).json({ status: 'error', message: 'from must be a valid date.' });
      dateRange[Op.gte] = from;
    }
    if (req.query.to) {
      const to = new Date(`${req.query.to}T23:59:59.999Z`);
      if (Number.isNaN(to.getTime())) return res.status(400).json({ status: 'error', message: 'to must be a valid date.' });
      dateRange[Op.lte] = to;
    }
    if (Object.keys(dateRange).length) where.created_at = dateRange;
    const logs = scopedIds.length ? await AuditLog.findAll({
      where,
      attributes: ['id', 'user_id', 'action', 'entity', 'created_at'],
      include: [{ model: User, as: 'user', attributes: ['email'], required: false }],
      order: [['created_at', 'DESC']],
      limit: 100,
    }) : [];
    await AuditLog.create({ user_id: req.user.id, action: 'VIEW_CLINIC_AUDIT_LOG', entity: 'AUDIT_LOG' });
    return res.json({ status: 'success', data: logs });
  } catch (error) { return sendError(res, error); }
});

router.post('/reminders/process', authorize(...worker), async (req, res) => {
  try {
    const result = await processClinicReminders(req.user.clinicId, req.user.id);

    return res.json({
      status: 'success',
      message: 'Reminder delivery simulation completed. No SMS or WhatsApp provider was contacted.',
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

router.get('/status-to-confirm', async (req, res) => {
  try {
    const visits = await listClinicVisitsToConfirm(req.user.clinicId);
    await AuditLog.create({ user_id: req.user.id, action: 'VIEW_STATUS_TO_CONFIRM', entity: 'VISIT_LIST' });
    return res.json({ status: 'success', data: visits });
  } catch (error) { return sendError(res, error); }
});

router.get('/follow-ups/not-reached', authorize('CLINIC_MANAGER'), async (req, res) => {
  try {
    const cases = await listNotReachedFollowUps(req.user.clinicId);
    await AuditLog.create({ user_id: req.user.id, action: 'VIEW_NOT_REACHED_CASES', entity: 'FOLLOW_UP_CASE' });
    return res.json({ status: 'success', data: cases });
  } catch (error) { return sendError(res, error); }
});

router.get('/follow-ups', async (req, res) => {
  try {
    const followUps = await listClinicFollowUps(req.user.clinicId, { createCases: req.user.role === 'HEALTH_WORKER' });
    await AuditLog.create({ user_id: req.user.id, action: 'VIEW_FOLLOW_UPS', entity: 'FOLLOW_UP_CASE' });

    return res.json({
      status: 'success',
      data: followUps,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

router.post('/follow-ups/:id/attempts', validateNumericId('id'), authorize(...worker), async (req, res) => {
  try {
    const result = await recordFollowUpAttempt(
      req.params.id,
      req.user.clinicId,
      req.body,
      req.user
    );

    return res.status(201).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

router.get('/mother/:motherId', validateNumericId('motherId'), async (req, res) => {
  try {
    const visits = await listMotherVisits(
      req.params.motherId,
      req.user.clinicId
    );
    await AuditLog.create({ user_id: req.user.id, action: 'VIEW_VISIT_CALENDAR', entity: 'MOTHER', entity_id: req.params.motherId });

    return res.json({
      status: 'success',
      data: visits,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

router.get('/:id', validateNumericId('id'), clinicGuard, async (req, res) => {
  try {
    const visit = await getClinicVisit(
      req.params.id,
      req.user.clinicId
    );
    await AuditLog.create({ user_id: req.user.id, action: 'VIEW_VISIT', entity: 'VISIT', entity_id: req.params.id });

    return res.json({
      status: 'success',
      data: visit,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

router.patch(
  '/:id/status',
  validateNumericId('id'),
  authorize(...worker),
  clinicGuard,
  async (req, res) => {
    try {
      const visit = await changeVisitStatus(
        req.params.id,
        req.user.clinicId,
        req.body?.status,
        req.user
      );

      return res.json({
        status: 'success',
        data: visit,
      });
    } catch (error) {
      return sendError(res, error);
    }
  }
);

router.post(
  '/:id/postpone',
  validateNumericId('id'),
  authorize(...worker),
  clinicGuard,
  async (req, res) => {
    try {
      const visit = await postponeClinicVisit(
        req.params.id,
        req.user.clinicId,
        req.body?.new_date,
        req.user
      );

      return res.json({
        status: 'success',
        data: visit,
      });
    } catch (error) {
      return sendError(res, error);
    }
  }
);

export default router;
