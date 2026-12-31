import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import app from '../../src/app.js';
import {
  assertTestDatabase,
  resetDatabase,
  seedBase,
  ensureCalendarRules,
  futureDate,
  pastDate,
  sequelize,
  User,
  Mother,
  Child,
  Visit,
  Reminder,
  Consent,
  FollowUpCase,
  AuditLog,
  CalendarRule,
} from './helpers.js';

const auth = (token) => `Bearer ${token}`;

const registerMother = async (token, overrides = {}) => {
  const res = await request(app)
    .post('/api/mothers')
    .set('Authorization', auth(token))
    .send({
      full_name: 'Synthetic Mother',
      phone: '+243812345678',
      expected_due_date: futureDate(60),
      consent_given: true,
      consent_channel: 'SMS',
      ...overrides,
    });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data;
};

test('integration tests refuse to run unless DB_NAME ends with _test', () => {
  assertTestDatabase();
});

test('login, lockout and password change', async () => {
  await resetDatabase();
  const base = await seedBase();

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: `  ${base.users.hwA.email.toUpperCase()}  `, password: base.password });
  assert.equal(login.status, 200);
  assert.equal(login.body.data.user.role, 'HEALTH_WORKER');
  assert.ok(login.body.data.token);

  for (let i = 0; i < 4; i += 1) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: base.users.hwA.email, password: 'WrongPassword1' });
    assert.equal(res.status, 401);
  }

  const fifthFailure = await request(app)
    .post('/api/auth/login')
    .send({ email: base.users.hwA.email, password: 'WrongPassword1' });
  assert.equal(fifthFailure.status, 423);

  const locked = await request(app)
    .post('/api/auth/login')
    .send({ email: base.users.hwA.email, password: base.password });
  assert.equal(locked.status, 423);

  const lockedUser = await User.findByPk(base.users.hwA.id);
  assert.ok(lockedUser.locked_until);

  const change = await request(app)
    .post('/api/auth/change-password')
    .set('Authorization', auth(login.body.data.token))
    .send({ currentPassword: base.password, newPassword: 'NewPassword123!' });
  assert.equal(change.status, 200);
  assert.equal(change.body.user.must_change_password, false);

  const relogin = await request(app)
    .post('/api/auth/login')
    .send({ email: base.users.hwA.email, password: 'NewPassword123!' });
  assert.equal(relogin.status, 200);
});


test('concurrent failed logins are serialized and cannot lose lockout increments', async () => {
  await resetDatabase();
  const base = await seedBase();

  const attempts = await Promise.all(
    Array.from({ length: 8 }, () => request(app)
      .post('/api/auth/login')
      .send({ email: base.users.hwA.email, password: 'WrongPassword1' }))
  );

  assert.equal(attempts.filter((res) => res.status === 401).length, 4);
  assert.equal(attempts.filter((res) => res.status === 423).length, 4);

  const lockedUser = await User.findByPk(base.users.hwA.id);
  assert.equal(lockedUser.failed_logins, 5);
  assert.ok(lockedUser.locked_until);
  assert.equal(
    await AuditLog.count({
      where: {
        user_id: base.users.hwA.id,
        action: 'LOGIN_FAILED',
      },
    }),
    5
  );
});

test('role enforcement across every route and admin isolation', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const motherId = created.mother.id;
  const visitsRes = await request(app)
    .get(`/api/visits/mother/${motherId}`)
    .set('Authorization', auth(base.tokens.hwA));
  assert.equal(visitsRes.status, 200);
  const visitId = visitsRes.body.data[0].id;

  const matrix = [
    ['POST', '/api/mothers', base.tokens.mgrA, 403],
    ['POST', '/api/mothers', base.tokens.admin, 403],
    ['GET', '/api/mothers', base.tokens.admin, 403],
    ['GET', `/api/mothers/${motherId}`, base.tokens.admin, 403],
    ['PUT', `/api/mothers/${motherId}`, base.tokens.mgrA, 403],
    ['POST', `/api/mothers/${motherId}/consent/withdraw`, base.tokens.mgrA, 403],
    ['POST', `/api/mothers/${motherId}/children`, base.tokens.mgrA, 403],
    ['PATCH', `/api/visits/${visitId}/status`, base.tokens.mgrA, 403],
    ['POST', `/api/visits/${visitId}/postpone`, base.tokens.mgrA, 403],
    ['POST', '/api/visits/reminders/process', base.tokens.mgrA, 403],
    ['POST', `/api/visits/follow-ups/${visitId}/attempts`, base.tokens.mgrA, 403],
    ['GET', `/api/visits/${visitId}`, base.tokens.admin, 403],
    ['GET', '/api/visits/follow-ups', base.tokens.admin, 403],
    ['GET', '/api/', undefined, 200],
    ['GET', '/health', undefined, 200],
  ];

  for (const [method, path, token, expected] of matrix) {
    const req = request(app)[method.toLowerCase()](path);
    if (token) req.set('Authorization', auth(token));
    const res = await req.send({});
    assert.equal(res.status, expected, `${method} ${path}: got ${res.status}, expected ${expected} (${JSON.stringify(res.body)})`);
  }

  const unauth = await request(app).get('/api/mothers');
  assert.equal(unauth.status, 401);
});

test('cross-clinic access is blocked on every clinic-scoped route', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const motherId = created.mother.id;
  const visitId = (await request(app)
    .get(`/api/visits/mother/${motherId}`)
    .set('Authorization', auth(base.tokens.hwA))).body.data[0].id;

  const crossClinic = [
    ['GET', `/api/mothers/${motherId}`, 403],
    ['PUT', `/api/mothers/${motherId}`, 403],
    ['POST', `/api/mothers/${motherId}/consent/withdraw`, 403],
    ['POST', `/api/mothers/${motherId}/children`, 403],
    ['GET', `/api/visits/mother/${motherId}`, 404],
    ['GET', `/api/visits/${visitId}`, 403],
    ['PATCH', `/api/visits/${visitId}/status`, 403],
    ['POST', `/api/visits/${visitId}/postpone`, 403],
  ];

  for (const [method, path, expected] of crossClinic) {
    const res = await request(app)[method.toLowerCase()](path)
      .set('Authorization', auth(base.tokens.hwB))
      .send({ full_name: 'Other', new_date: futureDate(10), status: 'attended' });
    assert.equal(res.status, expected, `${method} ${path}: ${res.status}`);
  }

  const listB = await request(app).get('/api/mothers').set('Authorization', auth(base.tokens.hwB));
  assert.equal(listB.status, 200);
  assert.equal(listB.body.data.length, 0);
});

test('consent, withdrawal, calendar generation and reminders', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  assert.equal(created.consent.active, true);

  const visits = await request(app)
    .get(`/api/visits/mother/${created.mother.id}`)
    .set('Authorization', auth(base.tokens.hwA));
  assert.equal(visits.status, 200);
  assert.equal(visits.body.data.length, 4);

  const reminders = await Reminder.findAll();
  assert.ok(reminders.length > 0);

  const dueReminder = reminders[0];
  await dueReminder.update({ scheduled_at: new Date(Date.now() - 60_000) });
  const processRes = await request(app)
    .post('/api/visits/reminders/process')
    .set('Authorization', auth(base.tokens.hwA));
  assert.equal(processRes.status, 200);
  assert.equal(processRes.body.data.processed, 1);
  assert.equal(processRes.body.data.results[0].status, 'sent');

  const withdrawal = await request(app)
    .post(`/api/mothers/${created.mother.id}/consent/withdraw`)
    .set('Authorization', auth(base.tokens.hwA));
  assert.equal(withdrawal.status, 200);
  assert.equal(withdrawal.body.data.consent_active, false);

  const mother = await Mother.findByPk(created.mother.id, { include: [{ model: Consent, as: 'consents' }] });
  assert.equal(mother.status, 'ARCHIVED');
  assert.equal(mother.consents[0].withdrawn_at !== null, true);

  const cancelled = await Reminder.count({ where: { status: 'cancelled' } });
  assert.ok(cancelled > 0);

  const audit = await AuditLog.findAll({ where: { action: 'WITHDRAW_CONSENT' } });
  assert.equal(audit.length, 1);
});

test('visit status, postpone, reminders and audit entries', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const visits = await request(app)
    .get(`/api/visits/mother/${created.mother.id}`)
    .set('Authorization', auth(base.tokens.hwA));
  const visitId = visits.body.data[0].id;
  const initialDate = visits.body.data[0].scheduled_date;

  const postpone = await request(app)
    .post(`/api/visits/${visitId}/postpone`)
    .set('Authorization', auth(base.tokens.hwA))
    .send({ new_date: futureDate(120) });
  assert.equal(postpone.status, 200);
  assert.equal(postpone.body.data.status, 'POSTPONED');
  assert.equal(postpone.body.data.original_date, initialDate);

  const details = await request(app)
    .get(`/api/visits/${visitId}`)
    .set('Authorization', auth(base.tokens.mgrA));
  assert.equal(details.status, 200);

  const invalidStatus = await request(app)
    .patch(`/api/visits/${visitId}/status`)
    .set('Authorization', auth(base.tokens.hwA))
    .send({ status: 'UNKNOWN' });
  assert.equal(invalidStatus.status, 400);

  await Visit.update({ scheduled_date: pastDate(2) }, { where: { id: visitId } });
  const status = await request(app)
    .patch(`/api/visits/${visitId}/status`)
    .set('Authorization', auth(base.tokens.hwA))
    .send({ status: 'attended' });
  assert.equal(status.status, 200);
  assert.equal(status.body.data.status, 'ATTENDED');

  const auditActions = (await AuditLog.findAll()).map((a) => a.action);
  assert.ok(auditActions.includes('CREATE'));
  assert.ok(auditActions.includes('POSTPONE'));
  assert.ok(auditActions.includes('UPDATE_STATUS'));
});

test('follow-ups and contact attempts', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const visits = await request(app)
    .get(`/api/visits/mother/${created.mother.id}`)
    .set('Authorization', auth(base.tokens.hwA));
  await Visit.update(
    { scheduled_date: pastDate(5), status: 'ABSENT' },
    { where: { id: visits.body.data[0].id } }
  );

  const list = await request(app)
    .get('/api/visits/follow-ups')
    .set('Authorization', auth(base.tokens.hwA));
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);
  const caseId = list.body.data[0].id;

  const invalid = await request(app)
    .post(`/api/visits/follow-ups/${caseId}/attempts`)
    .set('Authorization', auth(base.tokens.hwA))
    .send({ outcome: 'INVALID', level: 'PHONE_CALL' });
  assert.equal(invalid.status, 400);

  const attempt = await request(app)
    .post(`/api/visits/follow-ups/${caseId}/attempts`)
    .set('Authorization', auth(base.tokens.hwA))
    .send({ outcome: 'CONTACTED', level: 'PHONE_CALL', note: 'Synthetic test note' });
  assert.equal(attempt.status, 201);

  const updatedCase = await FollowUpCase.findByPk(caseId);
  assert.equal(updatedCase.attempts_count, 1);
  assert.equal(updatedCase.status, 'IN_PROGRESS');

  const crossClinic = await request(app)
    .post(`/api/visits/follow-ups/${caseId}/attempts`)
    .set('Authorization', auth(base.tokens.hwB))
    .send({ outcome: 'CONTACTED', level: 'PHONE_CALL' });
  assert.equal(crossClinic.status, 404);
});

test('transaction rollback leaves no partial mother/consent when calendar generation fails', async (t) => {
  await resetDatabase();
  const base = await seedBase();
  // Force a failure inside the registration transaction after mother/consent/audit inserts.
  t.mock.method(CalendarRule, 'findAll', async () => {
    throw new Error('Synthetic calendar generation failure');
  });

  const res = await request(app)
    .post('/api/mothers')
    .set('Authorization', auth(base.tokens.hwA))
    .send({
      full_name: 'Rollback Mother',
      phone: '+243812345678',
      expected_due_date: futureDate(60),
      consent_given: true,
      consent_channel: 'SMS',
    });
  assert.equal(res.status, 500);

  assert.equal(await Mother.count(), 0);
  assert.equal(await Consent.count(), 0);
  assert.equal(await AuditLog.count(), 0);
});

test('BUG 1: invalid numeric route parameters return JSON 400 without stack traces', async () => {
  await resetDatabase(); const base = await seedBase();
  const res = await request(app).get('/api/mothers/abc').set('Authorization', auth(base.tokens.hwA));
  assert.equal(res.status, 400); assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(JSON.stringify(res.body).includes('node_modules'), false);
});
test('BUG 2: malformed JSON returns JSON 400 without HTML stack trace', async () => {
  const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
  assert.equal(res.status, 400); assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(res.body.message, 'Invalid JSON request body.');
});
test('BUG 3: numeric login email is rejected with 400', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 123, password: 'Password123!' });
  assert.equal(res.status, 400);
});
test('BUG 4: impossible postpone date is rejected with 400', async () => {
  await resetDatabase(); await ensureCalendarRules(); const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const visits = await request(app).get(`/api/visits/mother/${created.mother.id}`).set('Authorization', auth(base.tokens.hwA));
  const res = await request(app).post(`/api/visits/${visits.body.data[0].id}/postpone`).set('Authorization', auth(base.tokens.hwA)).send({ new_date: '2027-02-31' });
  assert.equal(res.status, 400); assert.equal(JSON.stringify(res.body).includes('invalid input syntax'), false);
});
test('BUG 5: deactivated users are rejected immediately with an existing token', async () => {
  await resetDatabase(); const base = await seedBase();
  await User.update({ is_active: false }, { where: { id: base.users.hwA.id } });
  const res = await request(app).get('/api/mothers').set('Authorization', auth(base.tokens.hwA));
  assert.equal(res.status, 403); assert.equal(res.body.message, 'This account is inactive.');
});
test('BUG 6: archived mothers cannot be edited or have visits postponed', async () => {
  await resetDatabase(); await ensureCalendarRules(); const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const visits = await request(app).get(`/api/visits/mother/${created.mother.id}`).set('Authorization', auth(base.tokens.hwA));
  const visitId = visits.body.data[0].id;
  const withdrawal = await request(app).post(`/api/mothers/${created.mother.id}/consent/withdraw`).set('Authorization', auth(base.tokens.hwA));
  assert.equal(withdrawal.status, 200);
  const edit = await request(app).put(`/api/mothers/${created.mother.id}`).set('Authorization', auth(base.tokens.hwA)).send({ full_name: 'Blocked Update' });
  assert.equal(edit.status, 409);
  const postpone = await request(app).post(`/api/visits/${visitId}/postpone`).set('Authorization', auth(base.tokens.hwA)).send({ new_date: futureDate(120) });
  assert.equal(postpone.status, 409);
});
test('BUG 7: child birth date older than 24 months is rejected', async () => {
  await resetDatabase(); await ensureCalendarRules(); const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const res = await request(app).post(`/api/mothers/${created.mother.id}/children`).set('Authorization', auth(base.tokens.hwA)).send({ birth_date: '2001-01-01' });
  assert.equal(res.status, 400);
});
test('BUG 8: repeated postponement preserves the first original date', async () => {
  await resetDatabase(); await ensureCalendarRules(); const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const visits = await request(app).get(`/api/visits/mother/${created.mother.id}`).set('Authorization', auth(base.tokens.hwA));
  const visitId = visits.body.data[0].id; const originalDate = visits.body.data[0].scheduled_date;
  const first = await request(app).post(`/api/visits/${visitId}/postpone`).set('Authorization', auth(base.tokens.hwA)).send({ new_date: futureDate(120) });
  assert.equal(first.status, 200);
  const second = await request(app).post(`/api/visits/${visitId}/postpone`).set('Authorization', auth(base.tokens.hwA)).send({ new_date: futureDate(150) });
  assert.equal(second.status, 200); assert.equal(second.body.data.original_date, originalDate);
});
test('mandatory password change blocks protected routes but allows password change', async () => {
  await resetDatabase(); const base = await seedBase();
  await User.update({ must_change_password: true }, { where: { id: base.users.hwA.id } });
  const blocked = await request(app).get('/api/mothers').set('Authorization', auth(base.tokens.hwA));
  assert.equal(blocked.status, 403);
  const changed = await request(app).post('/api/auth/change-password').set('Authorization', auth(base.tokens.hwA)).send({ currentPassword: base.password, newPassword: 'ChangedPassword123!' });
  assert.equal(changed.status, 200);
  const allowed = await request(app).get('/api/mothers').set('Authorization', auth(changed.body.token));
  assert.equal(allowed.status, 200);
});


test('MVP: recording a birth generates postnatal and immunization visits with reminders', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const birthDate = futureDate(0);

  const response = await request(app)
    .post(`/api/mothers/${created.mother.id}/children`)
    .set('Authorization', auth(base.tokens.hwA))
    .send({ birth_date: birthDate });

  assert.equal(response.status, 201, JSON.stringify(response.body));
  assert.equal(response.body.data.child.birth_date, birthDate);

  const child = await Child.findByPk(response.body.data.child.id);
  assert.ok(child);

  const childVisits = await Visit.findAll({
    where: { mother_id: created.mother.id, child_id: child.id },
    include: [{ model: CalendarRule, as: 'calendarRule' }],
    order: [['scheduled_date', 'ASC']],
  });

  const postnatal = childVisits.filter((visit) => visit.visit_type === 'POSTNATAL');
  const immunization = childVisits.filter((visit) => visit.visit_type === 'IMMUNIZATION');

  assert.deepEqual(postnatal.map((visit) => visit.calendarRule.label).sort(), ['Day 10', 'Day 3', 'Day 42']);
  assert.deepEqual(immunization.map((visit) => visit.calendarRule.label).sort(), ['10 weeks', '14 weeks', '6 weeks', '9 months', 'At birth']);
  assert.ok(childVisits.every((visit) => visit.status === 'PLANNED'));
  assert.ok(childVisits.every((visit) => visit.scheduled_date >= birthDate));

  const reminders = await Reminder.findAll({
    where: { visit_id: childVisits.map((visit) => visit.id) },
  });
  assert.ok(reminders.length > 0);
  assert.ok(reminders.every((reminder) => ['scheduled'].includes(reminder.status)));
  assert.ok(reminders.every((reminder) => [1, 2].includes(reminder.offset_days)));

  const antenatalVisits = await Visit.findAll({
    where: { mother_id: created.mother.id, visit_type: 'ANTENATAL' },
  });
  assert.ok(antenatalVisits.length > 0);
  assert.ok(antenatalVisits.every((visit) => visit.status === 'CLOSED'));

  const antenatalIds = antenatalVisits.map((visit) => visit.id);
  const remainingAntenatalReminders = await Reminder.count({
    where: { visit_id: antenatalIds, status: 'scheduled' },
  });
  assert.equal(remainingAntenatalReminders, 0);
});

test('MVP: late birth registration skips past postnatal and immunization dates but keeps future visits', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await registerMother(base.tokens.hwA);
  const birthDate = pastDate(20);

  const response = await request(app)
    .post(`/api/mothers/${created.mother.id}/children`)
    .set('Authorization', auth(base.tokens.hwA))
    .send({ birth_date: birthDate });

  assert.equal(response.status, 201, JSON.stringify(response.body));

  const childVisits = await Visit.findAll({
    where: { mother_id: created.mother.id, child_id: response.body.data.child.id },
    include: [{ model: CalendarRule, as: 'calendarRule' }],
  });

  const labels = childVisits.map((visit) => visit.calendarRule.label).sort();
  assert.deepEqual(labels, ['10 weeks', '14 weeks', '6 weeks', '9 months', 'Day 42']);
  assert.ok(childVisits.every((visit) => visit.scheduled_date >= futureDate(0)));
  assert.ok(childVisits.every((visit) => visit.status === 'PLANNED'));

  const reminders = await Reminder.findAll({
    where: { visit_id: childVisits.map((visit) => visit.id) },
  });
  assert.ok(reminders.length > 0);
  assert.ok(reminders.every((reminder) => reminder.status === 'scheduled'));
});
