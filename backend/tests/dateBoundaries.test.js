import test from 'node:test';
import assert from 'node:assert/strict';

import sequelize from '../src/config/database.js';
import {
  Mother,
  Child,
  Consent,
  Visit,
  CalendarRule,
  AuditLog,
} from '../src/models/index.js';
import { registerMother } from '../src/services/motherService.js';
import { calculateVisitDate } from '../src/services/calendarService.js';

const CONTROLLED_NOW = '2026-06-15T12:00:00.000Z';
const healthWorker = { id: 71, role: 'HEALTH_WORKER', clinicId: 12 };

const motherPayload = (overrides = {}) => ({
  full_name: 'Boundary Mother',
  phone: '+243812345678',
  expected_due_date: '2026-09-15',
  consent_given: true,
  consent_channel: 'SMS',
  ...overrides,
});

function stubDatabase(t) {
  t.mock.method(sequelize, 'transaction', async (callback) => callback({}));
  t.mock.method(Mother, 'create', async (data) => ({ id: 101, ...data }));
  t.mock.method(Child, 'create', async (data) => ({ id: 201, ...data }));
  t.mock.method(Consent, 'create', async (data) => ({ id: 301, ...data }));
  t.mock.method(AuditLog, 'create', async (data) => data);
  t.mock.method(Mother, 'findByPk', async () => ({ id: 101, expected_due_date: null }));
  t.mock.method(Child, 'findAll', async () => []);
  t.mock.method(Visit, 'findAll', async () => []);
  t.mock.method(Visit, 'update', async () => [0]);
  t.mock.method(CalendarRule, 'findAll', async () => []);
}

test('registration due-date boundaries use a controlled clock', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(CONTROLLED_NOW) });
  stubDatabase(t);

  // Today and exactly 42 weeks ahead are accepted.
  await registerMother(motherPayload({ expected_due_date: '2026-06-15' }), healthWorker);
  await registerMother(motherPayload({ expected_due_date: '2027-04-05' }), healthWorker);

  await assert.rejects(
    registerMother(motherPayload({ expected_due_date: '2026-06-14' }), healthWorker),
    { statusCode: 400, message: 'The estimated due date must be within the next 42 weeks.' }
  );
  await assert.rejects(
    registerMother(motherPayload({ expected_due_date: '2027-04-06' }), healthWorker),
    { statusCode: 400 }
  );
  await assert.rejects(
    registerMother(motherPayload({ expected_due_date: '2027-02-31' }), healthWorker),
    { statusCode: 400, message: 'A valid estimated due date is required.' }
  );
});

test('registration child birth-date boundaries use a controlled clock', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(CONTROLLED_NOW) });
  stubDatabase(t);

  const withBirthDate = (birth_date) => {
    const { expected_due_date, ...rest } = motherPayload({ birth_date });
    return registerMother(rest, healthWorker);
  };

  // Today and exactly 24 months ago are accepted.
  await withBirthDate('2026-06-15');
  await withBirthDate('2024-06-15');

  await assert.rejects(
    withBirthDate('2024-06-14'),
    { statusCode: 400, message: 'The child birth date must be within the last 24 months.' }
  );
  await assert.rejects(
    withBirthDate('2026-06-16'),
    { statusCode: 400 }
  );
  await assert.rejects(
    withBirthDate('2001-01-01'),
    { statusCode: 400 }
  );
  await assert.rejects(
    withBirthDate('2027-02-31'),
    { statusCode: 400, message: 'A valid child birth date is required.' }
  );
});

test('calendar date arithmetic across month and leap-year boundaries', () => {
  assert.equal(calculateVisitDate('2028-02-28', 1), '2028-02-29');
  assert.equal(calculateVisitDate('2027-02-28', 1), '2027-03-01');
  assert.equal(calculateVisitDate('2027-01-01', -196), '2026-06-19');
  assert.equal(calculateVisitDate('2027-02-31', -1), '2027-03-02');
});
