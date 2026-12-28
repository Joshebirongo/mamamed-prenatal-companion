import { Op } from 'sequelize';
import { getNumericSystemSetting } from './settingsService.js';

import sequelize from '../config/database.js';
import {
  Reminder,
  Visit,
  Mother,
  Consent,
  AuditLog,
} from '../models/index.js';

const fail = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Simulates delivery for reminders that are due in one clinic.
 * No SMS or WhatsApp provider is contacted.
 */
export const processClinicReminders = async (clinicId, userId = null) => {
  if (!clinicId) {
    throw fail('A clinic context is required.', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const retryLimit = await getNumericSystemSetting('REMINDER_RETRY_LIMIT', 1, transaction);
    const dueReminders = await Reminder.findAll({
      where: {
        scheduled_at: { [Op.lte]: new Date() },
        [Op.or]: [
          { status: 'scheduled' },
          { status: 'failed', attempts: { [Op.lte]: retryLimit } },
        ],
      },
      include: [{
        model: Visit,
        as: 'visit',
        required: true,
        where: {
          status: ['PLANNED', 'POSTPONED'],
        },
        include: [{
          model: Mother,
          as: 'mother',
          required: true,
          where: {
            clinic_id: clinicId,
            status: 'ACTIVE',
          },
        }],
      }],
      order: [['scheduled_at', 'ASC'], ['id', 'ASC']],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    const results = [];

    for (const reminder of dueReminders) {
      const previousStatus = reminder.status;
      if (reminder.visit.scheduled_date < today()) {
        await reminder.update({ status: 'cancelled' }, { transaction });
        await AuditLog.create({
          user_id: userId,
          action: 'CANCEL_REMINDER',
          entity: 'REMINDER',
          entity_id: reminder.id,
          old_value: { status: previousStatus },
          new_value: { status: 'cancelled', reason: 'VISIT_DATE_PASSED' },
        }, { transaction });
        results.push({ reminder_id: reminder.id, status: 'cancelled' });
        continue;
      }

      const motherId = reminder.visit.mother.id;
      const activeConsent = await Consent.findOne({
        where: {
          mother_id: motherId,
          withdrawn_at: null,
        },
        transaction,
      });

      if (!activeConsent) {
        await reminder.update({ status: 'cancelled' }, { transaction });
        await AuditLog.create({
          user_id: userId,
          action: 'CANCEL_REMINDER',
          entity: 'REMINDER',
          entity_id: reminder.id,
          old_value: { status: previousStatus },
          new_value: { status: 'cancelled', reason: 'CONSENT_INACTIVE' },
        }, { transaction });
        results.push({ reminder_id: reminder.id, status: 'cancelled' });
        continue;
      }

      const sentAt = new Date();

      await reminder.update({
        status: 'sent',
        attempts: Number(reminder.attempts || 0) + 1,
        sent_at: sentAt,
      }, { transaction });

      await AuditLog.create({
        user_id: userId,
        action: previousStatus === 'failed' ? 'RETRY_REMINDER_DELIVERY' : 'SIMULATE_REMINDER_DELIVERY',
        entity: 'REMINDER',
        entity_id: reminder.id,
        old_value: { status: previousStatus, attempts: reminder.attempts },
        new_value: {
          status: 'sent',
          delivery: 'SIMULATED',
          offset_days: reminder.offset_days,
          sent_at: sentAt,
        },
      }, { transaction });

      results.push({
        reminder_id: reminder.id,
        status: 'sent',
        simulated: true,
        sent_at: sentAt,
      });
    }

    return {
      processed: results.length,
      results,
    };
  });
};


/** Read-only reminder delivery history for one clinic. */
export const listClinicReminderLog = async (clinicId, limit = 100, filters = {}) => {
  if (!clinicId) throw fail('A clinic context is required.', 400);
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const where = {};
  if (filters.status) {
    const status = String(filters.status).toLowerCase();
    if (!['scheduled', 'sent', 'failed', 'cancelled'].includes(status)) {
      throw fail('status must be scheduled, sent, failed, or cancelled.', 400);
    }
    where.status = status;
  }
  const range = {};
  if (filters.from) {
    const from = new Date(`${filters.from}T00:00:00.000Z`);
    if (Number.isNaN(from.getTime())) throw fail('from must be a valid date.', 400);
    range[Op.gte] = from;
  }
  if (filters.to) {
    const to = new Date(`${filters.to}T23:59:59.999Z`);
    if (Number.isNaN(to.getTime())) throw fail('to must be a valid date.', 400);
    range[Op.lte] = to;
  }
  if (Object.keys(range).length) where.scheduled_at = range;
  return Reminder.findAll({
    where,
    attributes: ['id', 'offset_days', 'scheduled_at', 'status', 'attempts', 'sent_at', 'created_at'],
    include: [{
      model: Visit,
      as: 'visit',
      required: true,
      attributes: ['id', 'visit_type', 'scheduled_date'],
      include: [{
        model: Mother,
        as: 'mother',
        required: true,
        where: { clinic_id: clinicId },
        attributes: ['id', 'full_name'],
      }],
    }],
    order: [['scheduled_at', 'DESC']],
    limit: safeLimit,
  });
};