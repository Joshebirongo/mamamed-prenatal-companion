import { Op } from 'sequelize';

import sequelize from '../config/database.js';
import {
  Mother,
  Child,
  CalendarRule,
  Visit,
  Reminder,
  Consent,
  AuditLog,
} from '../models/index.js';
import { getNumericSystemSetting } from './settingsService.js';

const today = () => new Date().toISOString().slice(0, 10);
const isValidDateOnly = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const isWithinLast24Months = (value) => {
  const limit = new Date(`${today()}T00:00:00.000Z`);
  limit.setUTCFullYear(limit.getUTCFullYear() - 2);
  return value >= limit.toISOString().slice(0, 10) && value <= today();
};

export const calculateVisitDate = (date, offset) => {
  const result = new Date(`${date}T00:00:00.000Z`);

  result.setUTCDate(result.getUTCDate() + Number(offset));

  return result.toISOString().slice(0, 10);
};

const plain = (value) =>
  typeof value?.get === 'function' ? value.get({ plain: true }) : value;

const fail = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const consentActive = async (motherId, transaction) =>
  Boolean(
    await Consent.findOne({
      where: {
        mother_id: motherId,
        withdrawn_at: null,
      },
      ...(transaction ? { transaction } : {}),
    })
  );

export const cancelScheduledReminders = async (visitIds, transaction) => {
  if (!visitIds?.length) {
    return 0;
  }

  const [count] = await Reminder.update(
    { status: 'cancelled' },
    {
      where: {
        visit_id: { [Op.in]: visitIds },
        status: { [Op.in]: ['scheduled', 'failed'] },
      },
      ...(transaction ? { transaction } : {}),
    }
  );

  return count;
};

export const scheduleVisitReminders = async (visit, transaction) => {
  const visitData = plain(visit);

  if (!(await consentActive(visitData.mother_id, transaction))) {
    return [];
  }

  const sendHour = await getNumericSystemSetting('REMINDER_SEND_HOUR', 9, transaction);
  const reminders = [];

  for (const offset of [2, 1]) {
    const scheduledAt = new Date(
      `${calculateVisitDate(visitData.scheduled_date, -offset)}T${String(sendHour).padStart(2, '0')}:00:00.000Z`
    );

    if (scheduledAt <= new Date()) continue;

    const existingReminder = await Reminder.findOne({
      where: {
        visit_id: visitData.id,
        offset_days: offset,
        status: 'scheduled',
      },
      ...(transaction ? { transaction } : {}),
    });

    if (existingReminder) {
      if (new Date(existingReminder.scheduled_at).getTime() !== scheduledAt.getTime()) {
        await existingReminder.update({ scheduled_at: scheduledAt }, transaction ? { transaction } : {});
      }
      reminders.push(existingReminder);
      continue;
    }

    const reminder = await Reminder.create(
      {
        visit_id: visitData.id,
        offset_days: offset,
        scheduled_at: scheduledAt,
        status: 'scheduled',
        attempts: 0,
      },
      transaction ? { transaction } : {}
    );

    reminders.push(reminder);
  }

  return reminders;
};

const createFromRules = async ({
  motherId,
  childId = null,
  anchor,
  anchorDate,
  transaction,
}) => {
  const rules = await CalendarRule.findAll({
    where: {
      anchor,
      is_active: true,
    },
    order: [
      ['offset_days', 'ASC'],
      ['id', 'ASC'],
    ],
    ...(transaction ? { transaction } : {}),
  });

  const createdVisits = [];

  for (const item of rules) {
    const rule = plain(item);
    const scheduledDate = calculateVisitDate(anchorDate, rule.offset_days);

    if (scheduledDate < today()) {
      continue;
    }

    const where = {
      mother_id: motherId,
      rule_id: rule.id,
      child_id: childId,
    };

    const existingVisit = await Visit.findOne({
      where,
      ...(transaction ? { transaction } : {}),
    });

    if (existingVisit) {
      continue;
    }

    const visit = await Visit.create(
      {
        ...where,
        visit_type: rule.visit_type,
        scheduled_date: scheduledDate,
        original_date: null,
        status: 'PLANNED',
      },
      ...(transaction ? [{ transaction }] : [{}])
    );

    await scheduleVisitReminders(visit, transaction);
    createdVisits.push(visit);
  }

  return createdVisits;
};

export const generateCalendarForMother = async (motherId, transaction) => {
  const mother = plain(
    await Mother.findByPk(
      motherId,
      ...(transaction ? [{ transaction }] : [{}])
    )
  );

  if (!mother) {
    throw fail('Mother record not found.', 404);
  }

  const createdVisits = [];

  if (mother.expected_due_date) {
    createdVisits.push(
      ...(await createFromRules({
        motherId,
        anchor: 'EDD',
        anchorDate: mother.expected_due_date,
        transaction,
      }))
    );
  }

  const children = await Child.findAll({
    where: { mother_id: motherId },
    order: [['birth_date', 'ASC']],
    ...(transaction ? { transaction } : {}),
  });

  if (children.length) {
    const antenatalVisits = await Visit.findAll({
      where: {
        mother_id: motherId,
        visit_type: 'ANTENATAL',
        status: ['PLANNED', 'POSTPONED'],
      },
      attributes: ['id'],
      ...(transaction ? { transaction } : {}),
    });

    await Visit.update(
      { status: 'CLOSED' },
      {
        where: {
          id: {
            [Op.in]: antenatalVisits.map((visit) => visit.id),
          },
        },
        ...(transaction ? { transaction } : {}),
      }
    );

    await cancelScheduledReminders(
      antenatalVisits.map((visit) => visit.id),
      transaction
    );

    for (const childRecord of children) {
      const child = plain(childRecord);

      createdVisits.push(
        ...(await createFromRules({
          motherId,
          childId: child.id,
          anchor: 'DOB',
          anchorDate: child.birth_date,
          transaction,
        }))
      );
    }
  }

  return createdVisits;
};

export const recalculateAntenatalVisits = async (
  motherId,
  newEDD,
  userId,
  transaction
) => {
  const visits = await Visit.findAll({
    where: {
      mother_id: motherId,
      visit_type: 'ANTENATAL',
      status: ['PLANNED', 'POSTPONED'],
    },
    include: [
      {
        model: CalendarRule,
        as: 'calendarRule',
      },
    ],
    ...(transaction
      ? {
          transaction,
          lock: {
            level: transaction.LOCK.UPDATE,
            of: Visit,
          },
        }
      : {}),
  });

  const changedVisitIds = [];

  for (const visit of visits) {
    const rule = plain(visit.calendarRule);

    if (!rule || rule.anchor !== 'EDD') {
      continue;
    }

    const newScheduledDate = calculateVisitDate(newEDD, rule.offset_days);

    if (newScheduledDate === visit.scheduled_date) {
      continue;
    }

    await visit.update(
      {
        original_date: visit.scheduled_date,
        scheduled_date: newScheduledDate,
        status: newScheduledDate < today() ? 'CLOSED' : 'PLANNED',
        updated_by: userId,
      },
      ...(transaction ? [{ transaction }] : [{}])
    );

    changedVisitIds.push(visit.id);
  }

  await cancelScheduledReminders(changedVisitIds, transaction);

  for (const visitId of changedVisitIds) {
    const visit = await Visit.findByPk(
      visitId,
      ...(transaction ? [{ transaction }] : [{}])
    );

    if (visit && visit.scheduled_date >= today()) {
      await scheduleVisitReminders(visit, transaction);
    }
  }

  return changedVisitIds.length;
};

export const recordChildBirth = async (
  motherId,
  clinicId,
  birthDate,
  user
) => {
  if (!isValidDateOnly(birthDate) || !isWithinLast24Months(birthDate)) {
    throw fail('The child birth date must be valid and within the last 24 months.', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const mother = await Mother.findOne({
      where: {
        id: motherId,
        clinic_id: clinicId,
        status: 'ACTIVE',
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!mother) {
      throw fail('Mother record not found.', 404);
    }

    const child = await Child.create(
      {
        mother_id: mother.id,
        birth_date: birthDate,
      },
      { transaction }
    );

    const antenatalVisits = await Visit.findAll({
      where: {
        mother_id: mother.id,
        visit_type: 'ANTENATAL',
        status: ['PLANNED', 'POSTPONED'],
      },
      attributes: ['id'],
      transaction,
    });

    await Visit.update(
      {
        status: 'CLOSED',
        updated_by: user.id,
      },
      {
        where: {
          id: {
            [Op.in]: antenatalVisits.map((visit) => visit.id),
          },
        },
        transaction,
      }
    );

    await cancelScheduledReminders(
      antenatalVisits.map((visit) => visit.id),
      transaction
    );

    const generatedVisits = await createFromRules({
      motherId,
      childId: child.id,
      anchor: 'DOB',
      anchorDate: birthDate,
      transaction,
    });

    await AuditLog.create(
      {
        user_id: user.id,
        action: 'RECORD_BIRTH',
        entity: 'MOTHER',
        entity_id: mother.id,
        old_value: null,
        new_value: {
          child_id: child.id,
          birth_date: birthDate,
        },
      },
      { transaction }
    );

    return {
      child,
      generated_visits: generatedVisits.length,
    };
  });
};

const healthWorker = (user) => {
  if (
    !user ||
    user.role !== 'HEALTH_WORKER' ||
    !user.id ||
    !user.clinicId
  ) {
    throw fail('Only an authenticated health worker can manage visits.', 403);
  }
};

const findVisit = async (id, clinicId, transaction) => {
  const visit = await Visit.findOne({
    where: { id },
    include: [
      {
        model: Mother,
        as: 'mother',
        attributes: ['id', 'clinic_id', 'status'],
      },
    ],
    ...(transaction
      ? {
          transaction,
          lock: {
            level: transaction.LOCK.UPDATE,
            of: Visit,
          },
        }
      : {}),
  });

  if (!visit || Number(visit.mother?.clinic_id) !== Number(clinicId)) {
    throw fail('Visit not found.', 404);
  }

  return visit;
};

export const listMotherVisits = async (motherId, clinicId) => {
  const mother = await Mother.findOne({
    where: {
      id: motherId,
      clinic_id: clinicId,
    },
  });

  if (!mother) {
    throw fail('Mother record not found.', 404);
  }

  return Visit.findAll({
    where: { mother_id: motherId },
    include: [
      {
        model: CalendarRule,
        as: 'calendarRule',
        attributes: ['label', 'visit_type', 'anchor', 'offset_days'],
      },
      {
        model: Reminder,
        as: 'reminders',
        attributes: [
          'id',
          'offset_days',
          'scheduled_at',
          'status',
          'attempts',
          'sent_at',
        ],
      },
    ],
    order: [['scheduled_date', 'ASC']],
  });
};

export const getClinicVisit = (id, clinicId) =>
  findVisit(id, clinicId);

export const changeVisitStatus = async (
  id,
  clinicId,
  status,
  user
) => {
  healthWorker(user);

  const nextStatus = String(status ?? '').toLowerCase();

  if (!['attended', 'absent', 'closed'].includes(nextStatus)) {
    throw fail('Status must be attended, absent, or closed.', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const visit = await findVisit(id, clinicId, transaction);

    if (!['PLANNED', 'POSTPONED'].includes(String(visit.status).toUpperCase())) {
      throw fail('Only planned or postponed visits can be updated.', 409);
    }

    if (
      ['attended', 'absent'].includes(nextStatus) &&
      visit.scheduled_date > today()
    ) {
      throw fail('An upcoming visit cannot be marked attended or absent.', 400);
    }

    const oldValue = {
      status: visit.status,
      scheduled_date: visit.scheduled_date,
    };

    await visit.update(
      {
        status: nextStatus.toUpperCase(),
        updated_by: user.id,
      },
      { transaction }
    );

    if (['attended', 'absent', 'closed'].includes(nextStatus)) {
      await cancelScheduledReminders([visit.id], transaction);
    }

    await AuditLog.create(
      {
        user_id: user.id,
        action: 'UPDATE_STATUS',
        entity: 'VISIT',
        entity_id: visit.id,
        old_value: oldValue,
        new_value: {
          status: nextStatus.toUpperCase(),
          scheduled_date: visit.scheduled_date,
        },
      },
      { transaction }
    );

    return visit;
  });
};

export const postponeClinicVisit = async (
  id,
  clinicId,
  newDate,
  user
) => {
  healthWorker(user);

  if (!isValidDateOnly(newDate) || newDate <= today()) {
    throw fail('The new visit date must be a valid future date.', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const visit = await findVisit(id, clinicId, transaction);

    if (visit.mother?.status !== 'ACTIVE') {
      throw fail('Visits belonging to archived mother records cannot be postponed.', 409);
    }

    if (!['PLANNED', 'POSTPONED'].includes(String(visit.status).toUpperCase())) {
      throw fail('Only planned or postponed visits can be postponed.', 409);
    }

    const oldValue = {
      scheduled_date: visit.scheduled_date,
      status: visit.status,
    };

    await cancelScheduledReminders([visit.id], transaction);

    await visit.update(
      {
        original_date: visit.original_date || visit.scheduled_date,
        scheduled_date: newDate,
        status: 'POSTPONED',
        updated_by: user.id,
      },
      { transaction }
    );

    await scheduleVisitReminders(visit, transaction);

    await AuditLog.create(
      {
        user_id: user.id,
        action: 'POSTPONE',
        entity: 'VISIT',
        entity_id: visit.id,
        old_value: oldValue,
        new_value: {
          scheduled_date: newDate,
          status: 'POSTPONED',
        },
      },
      { transaction }
    );

    return visit;
  });
};
