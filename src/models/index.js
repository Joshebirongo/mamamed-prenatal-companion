import User from './User.js';
import Role from './Role.js';
import Clinic from './Clinic.js';
import Mother from './Mother.js';
import Child from './Child.js';
import Visit from './Visit.js';
import CalendarRule from './CalendarRule.js';
import Reminder from './Reminder.js';
import Consent from './Consent.js';
import FollowUpCase from './FollowUpCase.js';
import FollowUpAttempt from './FollowUpAttempt.js';
import AuditLog from './AuditLog.js';
import SystemSetting from './SystemSetting.js';

User.belongsTo(Role, {
    foreignKey: 'role_id',
    as: 'role'
});

Role.hasMany(User, {
    foreignKey: 'role_id',
    as: 'users'
});

User.belongsTo(Clinic, {
    foreignKey: 'clinic_id',
    as: 'clinic'
});

Clinic.hasMany(User, {
    foreignKey: 'clinic_id',
    as: 'users'
});

Clinic.hasMany(Mother, {
    foreignKey: 'clinic_id',
    as: 'mothers'
});

Mother.belongsTo(Clinic, {
    foreignKey: 'clinic_id',
    as: 'clinic'
});

Mother.hasMany(Child, {
    foreignKey: 'mother_id',
    as: 'children'
});

Child.belongsTo(Mother, {
    foreignKey: 'mother_id',
    as: 'mother'
});

Mother.hasMany(Visit, {
    foreignKey: 'mother_id',
    as: 'visits'
});

Visit.belongsTo(Mother, {
    foreignKey: 'mother_id',
    as: 'mother'
});

Child.hasMany(Visit, {
    foreignKey: 'child_id',
    as: 'visits'
});

Visit.belongsTo(Child, {
    foreignKey: 'child_id',
    as: 'child'
});

CalendarRule.hasMany(Visit, {
    foreignKey: 'rule_id',
    as: 'visits'
});

Visit.belongsTo(CalendarRule, {
    foreignKey: 'rule_id',
    as: 'calendarRule'
});

User.hasMany(Visit, {
    foreignKey: 'updated_by',
    as: 'updatedVisits'
});

Visit.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updatedBy'
});

Mother.hasMany(Consent, {
    foreignKey: 'mother_id',
    as: 'consents'
});

Consent.belongsTo(Mother, {
    foreignKey: 'mother_id',
    as: 'mother'
});

User.hasMany(Consent, {
    foreignKey: 'given_by',
    as: 'givenConsents'
});

Consent.belongsTo(User, {
    foreignKey: 'given_by',
    as: 'givenBy'
});

Visit.hasMany(Reminder, {
    foreignKey: 'visit_id',
    as: 'reminders'
});

Reminder.belongsTo(Visit, {
    foreignKey: 'visit_id',
    as: 'visit'
});

Visit.hasOne(FollowUpCase, {
    foreignKey: 'visit_id',
    as: 'followUpCase'
});

FollowUpCase.belongsTo(Visit, {
    foreignKey: 'visit_id',
    as: 'visit'
});

FollowUpCase.hasMany(FollowUpAttempt, {
    foreignKey: 'follow_up_case_id',
    as: 'attempts'
});

FollowUpAttempt.belongsTo(FollowUpCase, {
    foreignKey: 'follow_up_case_id',
    as: 'followUpCase'
});

User.hasMany(FollowUpAttempt, {
    foreignKey: 'attempted_by',
    as: 'followUpAttempts'
});

FollowUpAttempt.belongsTo(User, {
    foreignKey: 'attempted_by',
    as: 'attemptedBy'
});

User.hasMany(AuditLog, {
    foreignKey: 'user_id',
    as: 'auditLogs'
});

AuditLog.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

User.hasMany(SystemSetting, {
    foreignKey: 'updated_by',
    as: 'updatedSettings'
});

SystemSetting.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updatedBy'
});

export {
    User,
    Role,
    Clinic,
    Mother,
    Child,
    Visit,
    CalendarRule,
    Reminder,
    Consent,
    FollowUpCase,
    FollowUpAttempt,
    AuditLog,
    SystemSetting
};