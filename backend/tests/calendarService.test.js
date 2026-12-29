import test from 'node:test';
import assert from 'node:assert/strict';

import Visit from '../src/models/Visit.js';
import { calculateVisitDate } from '../src/services/calendarService.js';

test('normalizes visit status values to uppercase before persistence', () => {
  const visit = Visit.build({ status: ' planned ' });
  assert.equal(visit.status, 'PLANNED');
});

test('rejects unsupported visit status values', async () => {
  const visit = Visit.build({ status: 'UNKNOWN' });
  await assert.rejects(
    visit.validate(),
    (error) => error.errors.some((item) => item.path === 'status')
  );
});

test('calculates antenatal contacts from EDD', () => {
  assert.equal(
    calculateVisitDate('2027-01-01', -196),
    '2026-06-19'
  );

  assert.equal(
    calculateVisitDate('2027-01-01', 0),
    '2027-01-01'
  );
});

test('calculates postnatal and immunization dates from birth', () => {
  assert.equal(
    calculateVisitDate('2026-12-01', 3),
    '2026-12-04'
  );

  assert.equal(
    calculateVisitDate('2026-12-01', 42),
    '2027-01-12'
  );

  assert.equal(
    calculateVisitDate('2026-12-01', 270),
    '2027-08-28'
  );
});
