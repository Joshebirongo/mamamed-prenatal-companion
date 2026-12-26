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

const fail = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const today = () => new Date().toISOString().slice(0, 10);

const allowedOutcomes = [
  'CONTACTED',
  'NO_ANSWER',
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
        status: ['PLANNED', 'POSTPONED', 'ABSENT'],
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
      where: { status: { [Op.notIn]: ['CLOSED', 'RESOLVED'] } },
      include: [{
        model: Visit,
        as: 'visit',
        required: true,
        where: {
          scheduled_date: { [Op.lt]: today() },
          status: ['PLANNED', 'POSTPONED', 'ABSENT'],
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
      order: [['opened_at', 'DESC']],
      transaction,
    });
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
          status: ['PLANNED', 'POSTPONED', 'ABSENT'],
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

    const nextStatus = outcome === 'RESOLVED' ? 'RESOLVED' : 'IN_PROGRESS';

    await followUpCase.update({
      attempts_count: Number(followUpCase.attempts_count || 0) + 1,
      status: nextStatus,
      closed_at: outcome === 'RESOLVED' ? attemptedAt : null,
    }, { transaction });

    await AuditLog.create({
      user_id: user.id,
      action: 'FOLLOW_UP_ATTEMPT',
      entity: 'FOLLOW_UP_CASE',
      entity_id: followUpCase.id,
      old_value: { status: previousStatus },
      new_value: {
        status: nextStatus,
        outcome,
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
