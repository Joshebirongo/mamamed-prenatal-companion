import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import sequelize from '../../src/config/database.js';
import {
  Role,
  Clinic,
  User,
  Mother,
  Child,
  Consent,
  Visit,
  Reminder,
  FollowUpCase,
  FollowUpAttempt,
  AuditLog,
  CalendarRule,
  SystemSetting,
} from '../../src/models/index.js';

export function assertTestDatabase() {
  const name = process.env.DB_NAME || '';
  assert.match(
    name,
    /_test$/i,
    `Refusing to run integration tests unless DB_NAME ends with "_test" (got "${name}")`
  );
}

export async function resetDatabase() {
  assertTestDatabase();
  await sequelize.query(`
    TRUNCATE TABLE
      follow_up_attempts,
      follow_up_cases,
      reminders,
      visits,
      consents,
      children,
      mothers,
      audit_logs,
      users,
      clinics,
      roles,
      system_settings
    RESTART IDENTITY CASCADE
  `);
}

let seq = 0;
export const uniq = (prefix) => `${prefix}_${Date.now().toString(36)}_${(++seq).toString(36)}`.slice(0, 30);

export async function seedBase() {
  const roleHw = await Role.create({ name: 'HEALTH_WORKER', description: 'Health worker' });
  const roleMgr = await Role.create({ name: 'CLINIC_MANAGER', description: 'Clinic manager' });
  const roleAdmin = await Role.create({ name: 'SYSTEM_ADMIN', description: 'Admin' });
  const clinicA = await Clinic.create({ name: uniq('ClinicA'), city: 'Goma' });
  const clinicB = await Clinic.create({ name: uniq('ClinicB'), city: 'Bukavu' });
  const hash = await bcrypt.hash('Password123!', 4);

  const mkUser = (overrides) => User.create({
    role_id: overrides.role_id,
    clinic_id: overrides.clinic_id ?? null,
    email: overrides.email ?? `${uniq('user').toLowerCase()}@test.local`,
    password_hash: overrides.password_hash ?? hash,
    is_active: overrides.is_active ?? true,
    must_change_password: overrides.must_change_password ?? false,
    failed_logins: 0,
    locked_until: null,
  });

  const hwA = await mkUser({ role_id: roleHw.id, clinic_id: clinicA.id, email: `${uniq('hwa').toLowerCase()}@test.local` });
  const mgrA = await mkUser({ role_id: roleMgr.id, clinic_id: clinicA.id, email: `${uniq('mgra').toLowerCase()}@test.local` });
  const admin = await mkUser({ role_id: roleAdmin.id, clinic_id: null, email: `${uniq('admin').toLowerCase()}@test.local` });
  const hwB = await mkUser({ role_id: roleHw.id, clinic_id: clinicB.id, email: `${uniq('hwb').toLowerCase()}@test.local` });

  const sign = (user, roleName, clinicId) => jwt.sign(
    { id: user.id, role: roleName, clinicId, mustChangePassword: user.must_change_password },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  return {
    roles: { roleHw, roleMgr, roleAdmin },
    clinics: { clinicA, clinicB },
    users: { hwA, mgrA, admin, hwB },
    tokens: {
      hwA: sign(hwA, 'HEALTH_WORKER', clinicA.id),
      mgrA: sign(mgrA, 'CLINIC_MANAGER', clinicA.id),
      admin: sign(admin, 'SYSTEM_ADMIN', null),
      hwB: sign(hwB, 'HEALTH_WORKER', clinicB.id),
    },
    password: 'Password123!',
  };
}

export function futureDate(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function pastDate(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export async function ensureCalendarRules() {
  const count = await CalendarRule.count();
  if (count > 0) return;
  const rules = [
    ...[12, 20, 26, 30, 34, 36, 38, 40].map((week) => ({
      visit_type: 'ANTENATAL',
      label: `${week} weeks`,
      anchor: 'EDD',
      offset_days: -((40 - week) * 7),
      is_active: true,
    })),
    ...[3, 10, 42].map((day) => ({
      visit_type: 'POSTNATAL',
      label: `Day ${day}`,
      anchor: 'DOB',
      offset_days: day,
      is_active: true,
    })),
    ...[
      { label: 'At birth', days: 0 },
      { label: '6 weeks', days: 42 },
      { label: '10 weeks', days: 70 },
      { label: '14 weeks', days: 98 },
      { label: '9 months', days: 270 },
    ].map((item) => ({
      visit_type: 'IMMUNIZATION',
      label: item.label,
      anchor: 'DOB',
      offset_days: item.days,
      is_active: true,
    })),
  ];
  await CalendarRule.bulkCreate(rules);
}

export {
  sequelize,
  Role,
  Clinic,
  User,
  Mother,
  Child,
  Consent,
  Visit,
  Reminder,
  FollowUpCase,
  FollowUpAttempt,
  AuditLog,
  CalendarRule,
  SystemSetting,
};
