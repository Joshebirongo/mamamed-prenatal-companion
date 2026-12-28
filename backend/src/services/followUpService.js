import { Op } from 'sequelize';

import sequelize from '../config/database.js';
import {
  FollowUpCase,
  FollowUpAttempt,
  Visit,
  Mother,
  Consent,
  AuditLog,
  User,
} from '../models/index.js';
import { cancelScheduledReminders, scheduleVisitReminders } from './calendarService.js';
import { getNumericSystemSetting } from './settingsService.js';

const fail = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const today = () => new Date().toISOString().slice(0, 10);

const allowedOutcomes = [
  'CONTACTED',
  'NO_ANSWER',
  'WRONG_NUMBER',
  'RESCHEDULED',
  'REFERRED',
  'DECLINED',
  'RESOLVED',
];

const allowedLevels = [
  'PHONE_CALL',
  'SMS',
  'WHATSAPP',
  'IN_PERSON',
];

/**
 * Creates one open follow-up case for each overdue, unresolved visit
 * in the authenticated clinic. Existing cases are never duplicated.
 */
export const listClinicFollowUps = async (clinicId) => {
  if (!clinicId) {
    throw fail('A clinic context is required.', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const overdueVisits = await Visit.findAll({
      where: {
        scheduled_date: { [Op.lt]: today() },
        status: 'ABSENT',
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
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    for (const visit of overdueVisits) {
      const consent = await Consent.findOne({
        where: { mother_id: visit.mother_id, withdrawn_at: null },
        transaction,
      });

      if (!consent) continue;

      await FollowUpCase.findOrCreate({
        where: { visit_id: visit.id },
        defaults: {
          visit_id: visit.id,
          status: 'OPEN',
          attempts_count: 0,
          opened_at: new Date(),
        },
        transaction,
      });
    }

    return FollowUpCase.findAll({
      where: { status: { [Op.in]: ['OPEN', 'IN_PROGRESS'] } },
      include: [{
        model: Visit,
        as: 'visit',
        required: true,
        where: {
          scheduled_date: { [Op.lt]: today() },
          status: 'ABSENT',
        },
        include: [{
          model: Mother,
          as: 'mother',
          required: true,
          where: {
            clinic_id: clinicId,
            status: 'ACTIVE',
          },
          attributes: ['id', 'clinic_id', 'full_name', 'phone', 'status'],
        }],
      }, {
        model: FollowUpAttempt,
        as: 'attempts',
        required: false,
        include: [{
          model: User,
          as: 'attemptedBy',
          attributes: ['id', 'email'],
        }],
      }],
      order: [[{ model: Visit, as: 'visit' }, 'scheduled_date', 'ASC']],
      transaction,
    });
  });
};


/** Visits whose status still needs confirmation; these are not missed visits. */
export const listClinicVisitsToConfirm = async (clinicId) => {
  if (!clinicId) throw fail('A clinic context is required.', 400);
  return Visit.findAll({
    where: { scheduled_date: { [Op.lt]: today() }, status: ['PLANNED', 'POSTPONED'] },
    include: [{
      model: Mother, as: 'mother', required: true,
      where: { clinic_id: clinicId, status: 'ACTIVE' },
      attributes: ['id', 'full_name', 'phone', 'clinic_id'],
    }],
    order: [['scheduled_date', 'ASC']],
  });
};

/** Clinic managers can review cases closed as not reached after the configured limit. */
export const listNotReachedFollowUps = async (clinicId) => {
  if (!clinicId) throw fail('A clinic context is required.', 400);
  return FollowUpCase.findAll({
    where: { status: 'NOT_REACHED' },
    include: [{
      model: Visit, as: 'visit', required: true,
      include: [{
        model: Mother, as: 'mother', required: true,
        where: { clinic_id: clinicId },
        attributes: ['id', 'full_name', 'phone', 'clinic_id'],
      }],
    }, {
      model: FollowUpAttempt, as: 'attempts', required: false,
      include: [{ model: User, as: 'attemptedBy', attributes: ['id', 'email'] }],
    }],
    order: [[{ model: Visit, as: 'visit' }, 'scheduled_date', 'ASC']],
  });
};

export const recordFollowUpAttempt = async (
  caseId,
  clinicId,
  data,
  user
) => {
  if (!user || user.role !== 'HEALTH_WORKER' || !user.id || !clinicId) {
    throw fail('Only an authenticated health worker can record a follow-up attempt.', 403);
  }

  const outcome = String(data?.outcome || '').trim().toUpperCase();
  const level = String(data?.level || '').trim().toUpperCase();
  const note = data?.note == null ? null : String(data.note).trim();

  if (!allowedOutcomes.includes(outcome)) {
    throw fail(`Outcome must be one of: ${allowedOutcomes.join(', ')}.`, 400);
  }

  if (!allowedLevels.includes(level)) {
    throw fail(`Level must be one of: ${allowedLevels.join(', ')}.`, 400);
  }

  if (note && note.length > 2000) {
    throw fail('The follow-up note must not exceed 2000 characters.', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const followUpCase = await FollowUpCase.findOne({
      where: { id: caseId },
      include: [{
        model: Visit,
        as: 'visit',
        required: true,
        where: {
          scheduled_date: { [Op.lt]: today() },
          status: 'ABSENT',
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
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!followUpCase) {
      throw fail('Follow-up case not found.', 404);
    }

    if (followUpCase.status === 'CLOSED' || followUpCase.status === 'RESOLVED') {
      throw fail('This follow-up case is already closed.', 409);
    }

    const consent = await Consent.findOne({
      where: {
        mother_id: followUpCase.visit.mother_id,
        withdrawn_at: null,
      },
      transaction,
    });

    if (!consent) {
      throw fail('Active consent is required before contacting this mother.', 409);
    }

    const previousStatus = followUpCase.status;
    const attemptedAt = new Date();

    const attempt = await FollowUpAttempt.create({
      follow_up_case_id: followUpCase.id,
      outcome,
      level,
      note: note || null,
      attempted_by: user.id,
      attempted_at: attemptedAt,
    }, { transaction });

    const nextCount = Number(followUpCase.attempts_count || 0) + 1;
    const maxAttempts = await getNumericSystemSetting('FOLLOW_UP_MAX_ATTEMPTS', 3, transaction);
    const unsuccessful = ['NO_ANSWER', 'WRONG_NUMBER'].includes(outcome);

    if (outcome === 'RESCHEDULED') {
      const newDate = data?.new_date;
      const parsed = typeof newDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(newDate)
        ? new Date(`${newDate}T00:00:00.000Z`) : null;
      if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== newDate || newDate <= today()) {
        throw fail('A valid future new_date is required for a rescheduled appointment.', 400);
      }
      await cancelScheduledReminders([followUpCase.visit.id], transaction);
      await followUpCase.visit.update({
        original_date: followUpCase.visit.original_date || followUpCase.visit.scheduled_date,
        scheduled_date: newDate,
        status: 'POSTPONED',
        updated_by: user.id,
      }, { transaction });
      await scheduleVisitReminders(followUpCase.visit, transaction);
    }

    const completed = ['RESCHEDULED', 'DECLINED', 'RESOLVED'].includes(outcome);
    const notReached = outcome === 'NO_ANSWER' && nextCount >= maxAttempts;
    const nextStatus = completed ? 'RESOLVED' : notReached ? 'NOT_REACHED' : 'IN_PROGRESS';

    await followUpCase.update({
      attempts_count: nextCount,
      status: nextStatus,
      closed_at: completed || notReached ? attemptedAt : null,
    }, { transaction });

    await AuditLog.create({
      user_id: user.id,
      action: 'FOLLOW_UP_ATTEMPT',
      entity: 'FOLLOW_UP_CASE',
      entity_id: followUpCase.id,
      old_value: { status: previousStatus },
      new_value: {
        status: nextStatus,
        attempts_count: nextCount,
        outcome,
        requires_phone_correction: outcome === 'WRONG_NUMBER',
        level,
        attempt_id: attempt.id,
      },
    }, { transaction });

    return {
      follow_up_case: followUpCase,
      attempt,
    };
  });
};
