import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../src/app.js';
import { resetDatabase, seedBase, ensureCalendarRules, futureDate, pastDate, User, Clinic, CalendarRule, SystemSetting } from './helpers.js';

const auth = (token) => ({ Authorization: `Bearer ${token}` });

test('MVP administration: clinics, manager accounts, calendar rules, settings and privacy-safe audit', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();

  const denied = await request(app).get('/api/admin/clinics').set(auth(base.tokens.hwA));
  assert.equal(denied.status, 403);

  const createdClinic = await request(app)
    .post('/api/admin/clinics')
    .set(auth(base.tokens.admin))
    .send({ name: 'Demo Clinic', city: 'Goma' });
  assert.equal(createdClinic.status, 201);
  const clinicId = createdClinic.body.data.id;

  const createdManager = await request(app)
    .post('/api/admin/users')
    .set(auth(base.tokens.admin))
    .send({ email: 'manager.demo@test.local', role: 'CLINIC_MANAGER', clinic_id: clinicId });
  assert.equal(createdManager.status, 201);
  assert.ok(createdManager.body.data.temporary_password);
  assert.equal(createdManager.body.data.user.must_change_password, true);

  const managerRecord = await User.findByPk(createdManager.body.data.user.id);
  assert.equal(managerRecord.must_change_password, true);
  assert.equal(managerRecord.clinic_id, clinicId);

  const newRule = await request(app)
    .post('/api/admin/calendar-rules')
    .set(auth(base.tokens.admin))
    .send({ visit_type: 'POSTNATAL', label: 'Day 21', anchor: 'DOB', offset_days: 21 });
  assert.equal(newRule.status, 201);

  const invalidRule = await request(app)
    .post('/api/admin/calendar-rules')
    .set(auth(base.tokens.admin))
    .send({ visit_type: 'ANTENATAL', label: 'Invalid anchor', anchor: 'DOB', offset_days: -10 });
  assert.equal(invalidRule.status, 400);

  const settings = await request(app)
    .patch('/api/admin/settings')
    .set(auth(base.tokens.admin))
    .send({ FOLLOW_UP_MAX_ATTEMPTS: 4, REMINDER_SEND_HOUR: 10 });
  assert.equal(settings.status, 200);
  assert.equal(settings.body.data.FOLLOW_UP_MAX_ATTEMPTS, '4');
  assert.equal(await SystemSetting.count(), 2);

  const audit = await request(app).get('/api/admin/audit-logs').set(auth(base.tokens.admin));
  assert.equal(audit.status, 200);
  assert.ok(audit.body.data.length >= 4);
  assert.equal(Object.hasOwn(audit.body.data[0], 'old_value'), false);
  assert.equal(Object.hasOwn(audit.body.data[0], 'new_value'), false);

  const adminMotherAccess = await request(app).get('/api/mothers').set(auth(base.tokens.admin));
  assert.equal(adminMotherAccess.status, 403);

  const deactivated = await request(app)
    .patch(`/api/admin/clinics/${clinicId}`)
    .set(auth(base.tokens.admin))
    .send({ is_active: false });
  assert.equal(deactivated.status, 200);
  assert.equal(deactivated.body.data.is_active, false);
  const blockedLogin = await request(app).post('/api/auth/login').send({
    email: 'manager.demo@test.local', password: createdManager.body.data.temporary_password,
  });
  assert.equal(blockedLogin.status, 403);
});

test('MVP clinic manager can create and deactivate only their own health workers', async () => {
  await resetDatabase();
  const base = await seedBase();

  const created = await request(app)
    .post('/api/staff')
    .set(auth(base.tokens.mgrA))
    .send({ email: 'worker.new@test.local' });
  assert.equal(created.status, 201);
  assert.ok(created.body.data.temporary_password);
  assert.equal(created.body.data.user.role, 'HEALTH_WORKER');
  assert.equal(created.body.data.user.clinic_id, base.clinics.clinicA.id);

  const workerId = created.body.data.user.id;
  const list = await request(app).get('/api/staff').set(auth(base.tokens.mgrA));
  assert.equal(list.status, 200);
  assert.ok(list.body.data.some((user) => Number(user.id) === Number(workerId)));

  const deactivated = await request(app)
    .patch(`/api/staff/${workerId}`)
    .set(auth(base.tokens.mgrA))
    .send({ is_active: false });
  assert.equal(deactivated.status, 200);
  assert.equal(deactivated.body.data.is_active, false);

  const crossClinic = await request(app)
    .patch(`/api/staff/${workerId}`)
    .set(auth(base.tokens.hwB))
    .send({ is_active: true });
  assert.equal(crossClinic.status, 403);

  const user = await User.findByPk(workerId);
  assert.equal(user.is_active, false);
  assert.equal(await Clinic.count(), 2);
  assert.ok(await CalendarRule.count() > 0);
});


test('MVP follow-up rules: unconfirmed visits stay separate and unsuccessful attempts stop at the configured limit', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const mother = await request(app).post('/api/mothers').set(auth(base.tokens.hwA)).send({
    full_name: 'Follow-up Rule Mother', phone: '+243812345679',
    expected_due_date: futureDate(60), consent_given: true, consent_channel: 'SMS',
  });
  assert.equal(mother.status, 201);
  const visits = await request(app).get(`/api/visits/mother/${mother.body.data.mother.id}`).set(auth(base.tokens.hwA));
  const visitId = visits.body.data[0].id;

  await (await import('../../src/models/index.js')).Visit.update(
    { scheduled_date: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10), status: 'PLANNED' },
    { where: { id: visitId } },
  );
  const confirmation = await request(app).get('/api/visits/status-to-confirm').set(auth(base.tokens.hwA));
  assert.equal(confirmation.status, 200);
  assert.ok(confirmation.body.data.some(v => Number(v.id) === Number(visitId)));
  const noMissedCase = await request(app).get('/api/visits/follow-ups').set(auth(base.tokens.hwA));
  assert.equal(noMissedCase.body.data.length, 0);

  const { Visit } = await import('../../src/models/index.js');
  await Visit.update({ status: 'ABSENT' }, { where: { id: visitId } });
  const queue = await request(app).get('/api/visits/follow-ups').set(auth(base.tokens.hwA));
  assert.equal(queue.status, 200);
  const caseId = queue.body.data[0].id;
  for (let i = 0; i < 3; i += 1) {
    const attempt = await request(app).post(`/api/visits/follow-ups/${caseId}/attempts`)
      .set(auth(base.tokens.hwA)).send({ outcome: 'NO_ANSWER', level: 'PHONE_CALL' });
    assert.equal(attempt.status, 201);
  }
  const { FollowUpCase } = await import('../../src/models/index.js');
  const closed = await FollowUpCase.findByPk(caseId);
  assert.equal(closed.status, 'NOT_REACHED');
  assert.equal(closed.attempts_count, 3);
  const daily = await request(app).get('/api/visits/follow-ups').set(auth(base.tokens.hwA));
  assert.equal(daily.body.data.length, 0);
  const managerView = await request(app).get('/api/visits/follow-ups/not-reached').set(auth(base.tokens.mgrA));
  assert.equal(managerView.status, 200);
  assert.equal(managerView.body.data.length, 1);
});


test('MVP consent deletion removes the full patient data graph and retains anonymous audit metadata', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await request(app).post('/api/mothers').set(auth(base.tokens.hwA)).send({
    full_name: 'Deletion Request Mother', phone: '+243812345680',
    expected_due_date: futureDate(70), consent_given: true, consent_channel: 'SMS',
  });
  assert.equal(created.status, 201);
  const motherId = created.body.data.mother.id;
  const visitsBefore = await (await import('../../src/models/index.js')).Visit.count({ where: { mother_id: motherId } });
  assert.ok(visitsBefore > 0);

  const deleted = await request(app).delete(`/api/mothers/${motherId}`).set(auth(base.tokens.hwA));
  assert.equal(deleted.status, 200);
  const models = await import('../../src/models/index.js');
  assert.equal(await models.Mother.count({ where: { id: motherId } }), 0);
  assert.equal(await models.Consent.count({ where: { mother_id: motherId } }), 0);
  assert.equal(await models.Visit.count({ where: { mother_id: motherId } }), 0);
  assert.equal(await models.Reminder.count(), 0);
  const audit = await models.AuditLog.findOne({ where: { action: 'DELETE_MOTHER_RECORD' } });
  assert.ok(audit);
  assert.equal(await models.AuditLog.count({ where: { entity_id: motherId } }), 0, 'patient-linked audit payloads must also be removed');
  assert.equal(audit.entity_id, null);
  assert.deepEqual(audit.new_value, { record_deleted: true, clinic_id: base.clinics.clinicA.id });
});

test('clinic reminder log and manager audit history are clinic-scoped and omit sensitive field values', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await request(app).post('/api/mothers').set(auth(base.tokens.hwA)).send({
    full_name: 'Reminder Log Mother', phone: '+243812345681',
    expected_due_date: futureDate(80), consent_given: true, consent_channel: 'SMS',
  });
  assert.equal(created.status, 201);

  const reminders = await request(app).get('/api/visits/reminders').set(auth(base.tokens.mgrA));
  assert.equal(reminders.status, 200);
  assert.ok(reminders.body.data.length > 0);
  assert.equal(reminders.body.data[0].visit.mother.full_name, 'Reminder Log Mother');
  const scheduledOnly = await request(app).get('/api/visits/reminders?status=scheduled').set(auth(base.tokens.mgrA));
  assert.ok(scheduledOnly.body.data.every(item => item.status === 'scheduled'));
  const invalidStatus = await request(app).get('/api/visits/reminders?status=unknown').set(auth(base.tokens.mgrA));
  assert.equal(invalidStatus.status, 400);

  const history = await request(app).get('/api/visits/audit-logs').set(auth(base.tokens.mgrA));
  assert.equal(history.status, 200);
  assert.ok(history.body.data.some(item => item.action === 'CREATE'));
  assert.equal(Object.hasOwn(history.body.data[0], 'old_value'), false);

  const otherClinic = await request(app).get('/api/visits/reminders').set(auth(base.tokens.hwB));
  assert.equal(otherClinic.status, 200);
  assert.equal(otherClinic.body.data.length, 0);
});


test('wrong-number cases stay open for correction and rescheduled contact completes the follow-up', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await request(app).post('/api/mothers').set(auth(base.tokens.hwA)).send({
    full_name: 'Wrong Number Mother', phone: '+243812345682',
    expected_due_date: futureDate(90), consent_given: true, consent_channel: 'SMS',
  });
  const motherId = created.body.data.mother.id;
  const models = await import('../../src/models/index.js');
  const visit = await models.Visit.findOne({ where: { mother_id: motherId } });
  await visit.update({ scheduled_date: new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10), status: 'ABSENT' });
  const queue = await request(app).get('/api/visits/follow-ups').set(auth(base.tokens.hwA));
  const caseId = queue.body.data[0].id;

  for (let i = 0; i < 3; i += 1) {
    const attempt = await request(app).post(`/api/visits/follow-ups/${caseId}/attempts`)
      .set(auth(base.tokens.hwA)).send({ outcome: 'WRONG_NUMBER', level: 'PHONE_CALL' });
    assert.equal(attempt.status, 201);
  }
  const openCase = await models.FollowUpCase.findByPk(caseId);
  assert.equal(openCase.status, 'IN_PROGRESS');
  assert.equal(openCase.attempts_count, 3);

  const invalidReschedule = await request(app).post(`/api/visits/follow-ups/${caseId}/attempts`)
    .set(auth(base.tokens.hwA)).send({ outcome: 'RESCHEDULED', level: 'PHONE_CALL' });
  assert.equal(invalidReschedule.status, 400);

  const newDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const rescheduled = await request(app).post(`/api/visits/follow-ups/${caseId}/attempts`)
    .set(auth(base.tokens.hwA)).send({ outcome: 'RESCHEDULED', level: 'PHONE_CALL', new_date: newDate });
  assert.equal(rescheduled.status, 201);
  assert.equal((await models.FollowUpCase.findByPk(caseId)).status, 'RESOLVED');
  assert.equal((await models.Visit.findByPk(visit.id)).scheduled_date, newDate);
  assert.equal((await models.Visit.findByPk(visit.id)).status, 'POSTPONED');
});

test('calendar rules reject gestational weeks outside 1 to 42 and audit filters are applied', async () => {
  await resetDatabase();
  const base = await seedBase();
  const invalid = await request(app).post('/api/admin/calendar-rules').set(auth(base.tokens.admin))
    .send({ visit_type: 'ANTENATAL', label: 'Week 43', anchor: 'EDD', offset_days: 21 });
  assert.equal(invalid.status, 400);

  const created = await request(app).post('/api/mothers').set(auth(base.tokens.hwA)).send({
    full_name: 'Audit Filter Mother', phone: '+243812345683',
    expected_due_date: futureDate(90), consent_given: true, consent_channel: 'SMS',
  });
  assert.equal(created.status, 201);
  const history = await request(app).get('/api/visits/audit-logs?action=CREATE').set(auth(base.tokens.mgrA));
  assert.equal(history.status, 200);
  assert.ok(history.body.data.every(item => item.action === 'CREATE'));
  const invalidFilter = await request(app).get('/api/visits/audit-logs?user_id=not-a-number').set(auth(base.tokens.mgrA));
  assert.equal(invalidFilter.status, 400);
});


test('failed reminder delivery is retried only up to the configured retry limit', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await request(app).post('/api/mothers').set(auth(base.tokens.hwA)).send({
    full_name: 'Reminder Retry Mother', phone: '+243812345684',
    expected_due_date: futureDate(100), consent_given: true, consent_channel: 'SMS',
  });
  const models = await import('../../src/models/index.js');
  const visit = await models.Visit.findOne({ where: { mother_id: created.body.data.mother.id } });
  const reminder = await models.Reminder.findOne({ where: { visit_id: visit.id } });
  await models.SystemSetting.create({ setting_key: 'REMINDER_RETRY_LIMIT', setting_value: '1', updated_by: base.users.admin.id });
  await reminder.update({ status: 'failed', attempts: 1, scheduled_at: new Date(Date.now() - 60_000) });

  const processed = await request(app).post('/api/visits/reminders/process').set(auth(base.tokens.hwA));
  assert.equal(processed.status, 200);
  assert.equal(processed.body.data.processed, 1);
  const updated = await models.Reminder.findByPk(reminder.id);
  assert.equal(updated.status, 'sent');
  assert.equal(updated.attempts, 2);

  await updated.update({ status: 'failed', attempts: 2, scheduled_at: new Date(Date.now() - 60_000) });
  const exhausted = await request(app).post('/api/visits/reminders/process').set(auth(base.tokens.hwA));
  assert.equal(exhausted.status, 200);
  assert.equal(exhausted.body.data.processed, 0);
  assert.equal((await models.Reminder.findByPk(reminder.id)).status, 'failed');
});


test('daily follow-up scheduler generates clinic queues once per day', async () => {
  await resetDatabase();
  await ensureCalendarRules();
  const base = await seedBase();
  const created = await request(app).post('/api/mothers').set(auth(base.tokens.hwA)).send({
    full_name: 'Scheduled Follow-up Mother', phone: '+243812345685',
    expected_due_date: futureDate(90), consent_given: true, consent_channel: 'SMS',
  });
  const models = await import('../../src/models/index.js');
  const visit = await models.Visit.findOne({ where: { mother_id: created.body.data.mother.id } });
  await visit.update({ scheduled_date: pastDate(1), status: 'ABSENT' });

  const { generateDailyFollowUps } = await import('../../src/services/dailyFollowUpScheduler.js');
  const first = await generateDailyFollowUps({ force: true });
  assert.equal(first.generated, true);
  assert.equal(first.clinics, 2);
  assert.equal(first.cases, 1);
  const second = await generateDailyFollowUps({ force: true });
  assert.equal(second.generated, false);
});
