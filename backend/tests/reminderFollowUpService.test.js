import test from 'node:test';
import assert from 'node:assert/strict';

import sequelize from '../src/config/database.js';
import {
  Reminder,
  Visit,
  Consent,
  FollowUpCase,
  FollowUpAttempt,
  AuditLog,
} from '../src/models/index.js';
import {
  processClinicReminders,
} from '../src/services/reminderService.js';
import {
  scheduleVisitReminders,
  changeVisitStatus,
} from '../src/services/calendarService.js';
import {
  listClinicFollowUps,
  recordFollowUpAttempt,
} from '../src/services/followUpService.js';

const healthWorker = {
  id: 71,
  role: 'HEALTH_WORKER',
  clinicId: 12,
};

const mockTransaction = (t) => {
  t.mock.method(sequelize, 'transaction', async (callback) =>
    callback({ LOCK: { UPDATE: 'UPDATE' } })
  );
};

test('simulates a due reminder only when consent is active', async (t) => {
  mockTransaction(t);

  const reminder = {
    id: 10,
    attempts: 0,
    visit: { mother: { id: 101 } },
    update: async (values) => Object.assign(reminder, values),
  };

  t.mock.method(Reminder, 'findAll', async () => [reminder]);
  t.mock.method(Consent, 'findOne', async () => ({ id: 1, withdrawn_at: null }));
  t.mock.method(AuditLog, 'create', async (data) => data);

  const result = await processClinicReminders(12);

  assert.equal(result.processed, 1);
  assert.equal(result.results[0].status, 'sent');
  assert.equal(result.results[0].simulated, true);
  assert.equal(reminder.attempts, 1);
  assert.ok(reminder.sent_at instanceof Date);
});

test('cancels a due reminder when active consent is missing', async (t) => {
  mockTransaction(t);

  const reminder = {
    id: 11,
    attempts: 0,
    visit: { mother: { id: 102 } },
    update: async (values) => Object.assign(reminder, values),
  };

  t.mock.method(Reminder, 'findAll', async () => [reminder]);
  t.mock.method(Consent, 'findOne', async () => null);
  t.mock.method(AuditLog, 'create', async (data) => data);

  const result = await processClinicReminders(12);

  assert.equal(result.results[0].status, 'cancelled');
  assert.equal(reminder.status, 'cancelled');
  assert.equal(reminder.attempts, 0);
});

test('rejects reminder processing without a clinic context', async () => {
  await assert.rejects(
    processClinicReminders(null),
    { statusCode: 400 }
  );
});

test('creates missed-visit follow-up cases only when consent is active', async (t) => {
  mockTransaction(t);

  let createdCases = 0;

  t.mock.method(Visit, 'findAll', async () => [
    { id: 55, mother_id: 105 },
  ]);
  t.mock.method(Consent, 'findOne', async () => ({ id: 5 }));
  t.mock.method(FollowUpCase, 'findOrCreate', async () => {
    createdCases += 1;
    return [{ id: 20 }, true];
  });
  t.mock.method(FollowUpCase, 'findAll', async () => [{ id: 20 }]);

  const result = await listClinicFollowUps(12);

  assert.equal(createdCases, 1);
  assert.equal(result.length, 1);
});

test('does not create follow-up cases without active consent', async (t) => {
  mockTransaction(t);

  let createdCases = 0;

  t.mock.method(Visit, 'findAll', async () => [
    { id: 56, mother_id: 106 },
  ]);
  t.mock.method(Consent, 'findOne', async () => null);
  t.mock.method(FollowUpCase, 'findOrCreate', async () => {
    createdCases += 1;
    return [{ id: 21 }, true];
  });
  t.mock.method(FollowUpCase, 'findAll', async () => []);

  await listClinicFollowUps(12);

  assert.equal(createdCases, 0);
});

test('rejects an invalid follow-up outcome', async () => {
  await assert.rejects(
    recordFollowUpAttempt(1, 12, {
      outcome: 'INVALID',
      level: 'PHONE_CALL',
    }, healthWorker),
    { statusCode: 400 }
  );
});

test('rejects follow-up attempts from users without the health-worker role', async () => {
  await assert.rejects(
    recordFollowUpAttempt(1, 12, {
      outcome: 'CONTACTED',
      level: 'PHONE_CALL',
    }, { ...healthWorker, role: 'CLINIC_MANAGER' }),
    { statusCode: 403 }
  );
});

test('records a follow-up attempt and updates its case', async (t) => {
  mockTransaction(t);

  const followUpCase = {
    id: 30,
    status: 'OPEN',
    attempts_count: 0,
    visit: { mother_id: 110 },
    update: async (values) => Object.assign(followUpCase, values),
  };

  let attemptData;
  let auditData;

  t.mock.method(FollowUpCase, 'findOne', async () => followUpCase);
  t.mock.method(Consent, 'findOne', async () => ({ id: 7 }));
  t.mock.method(FollowUpAttempt, 'create', async (data) => {
    attemptData = data;
    return { id: 40, ...data };
  });
  t.mock.method(AuditLog, 'create', async (data) => {
    auditData = data;
    return data;
  });

  const result = await recordFollowUpAttempt(30, 12, {
    outcome: 'CONTACTED',
    level: 'PHONE_CALL',
    note: 'Mother was reached.',
  }, healthWorker);

  assert.equal(attemptData.follow_up_case_id, 30);
  assert.equal(attemptData.attempted_by, healthWorker.id);
  assert.equal(followUpCase.attempts_count, 1);
  assert.equal(followUpCase.status, 'IN_PROGRESS');
  assert.equal(result.attempt.id, 40);
  assert.equal(auditData.old_value.status, 'OPEN');
  assert.equal(auditData.new_value.status, 'IN_PROGRESS');
});

test('does not recreate a reminder already sent for the same visit date', async (t) => {
  const existingReminder = { id: 99, status: 'sent' };
  let createCalls = 0;
  const queriedOffsets = [];

  t.mock.method(Consent, 'findOne', async () => ({ id: 8 }));
  t.mock.method(Reminder, 'findOne', async ({ where }) => {
    queriedOffsets.push(where.offset_days);
    assert.equal(where.status, 'scheduled');
    return existingReminder;
  });
  t.mock.method(Reminder, 'create', async () => {
    createCalls += 1;
    return { id: 100 };
  });

  const reminders = await scheduleVisitReminders({
    id: 70,
    mother_id: 170,
    scheduled_date: '2099-01-01',
  });

  assert.equal(reminders.length, 2);
  assert.equal(createCalls, 0);
  assert.deepEqual(queriedOffsets, [2, 1]);
});

test('does not allow a follow-up attempt for a case outside the clinic', async (t) => {
  mockTransaction(t);
  t.mock.method(FollowUpCase, 'findOne', async () => null);

  await assert.rejects(
    recordFollowUpAttempt(999, 12, {
      outcome: 'CONTACTED',
      level: 'PHONE_CALL',
    }, healthWorker),
    { statusCode: 404, message: 'Follow-up case not found.' }
  );
});

test('cancels a due reminder when its visit date has already passed', async (t) => {
  mockTransaction(t);

  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const reminder = {
    id: 12,
    attempts: 0,
    visit: {
      scheduled_date: yesterday.toISOString().slice(0, 10),
      mother: { id: 103 },
    },
    update: async (values) => Object.assign(reminder, values),
  };

  t.mock.method(Reminder, 'findAll', async () => [reminder]);
  t.mock.method(Consent, 'findOne', async () => {
    assert.fail('Consent must not be checked for an expired visit reminder.');
  });
  t.mock.method(AuditLog, 'create', async (data) => data);

  const result = await processClinicReminders(12);

  assert.equal(result.results[0].status, 'cancelled');
  assert.equal(reminder.status, 'cancelled');
});

test('cancels pending reminders when a visit is marked absent', async (t) => {
  mockTransaction(t);

  const visit = {
    id: 14,
    status: 'PLANNED',
    scheduled_date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
    mother: { id: 101, clinic_id: 12 },
    update: async (values) => Object.assign(visit, values),
  };

  let reminderUpdate;
  t.mock.method(Visit, 'findOne', async () => visit);
  t.mock.method(Reminder, 'update', async (values) => {
    reminderUpdate = values;
    return [1];
  });
  t.mock.method(AuditLog, 'create', async (values) => values);

  await changeVisitStatus(14, 12, 'absent', healthWorker);

  assert.equal(visit.status, 'ABSENT');
  assert.equal(reminderUpdate.status, 'cancelled');
});


test('creates a new scheduled reminder while preserving a previously sent reminder', async (t) => {
  let createCalls = 0;
  t.mock.method(Consent, 'findOne', async () => ({ id: 9 }));
  t.mock.method(Reminder, 'findOne', async () => null);
  t.mock.method(Reminder, 'create', async (data) => ({ id: ++createCalls, ...data }));

  const reminders = await scheduleVisitReminders({
    id: 71,
    mother_id: 171,
    scheduled_date: '2099-01-01',
  });

  assert.equal(reminders.length, 2);
  assert.equal(createCalls, 2);
  assert.ok(reminders.every((reminder) => reminder.status === 'scheduled'));
});
