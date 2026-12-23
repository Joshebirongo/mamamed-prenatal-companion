import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateVisitDate } from '../src/services/calendarService.js';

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
