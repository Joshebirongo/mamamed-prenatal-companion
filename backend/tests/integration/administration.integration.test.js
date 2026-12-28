import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../../src/app.js';
import { resetDatabase, seedBase, ensureCalendarRules, User, Clinic, CalendarRule, SystemSetting } from './helpers.js';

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
