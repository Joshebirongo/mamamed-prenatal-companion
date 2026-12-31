import { Op } from 'sequelize';
import { generateCalendarForMother, recalculateAntenatalVisits, recordChildBirth } from './calendarService.js';
import sequelize from '../config/database.js';
import {
    Mother,
    Child,
    Consent,
    Visit,
    Reminder,
    FollowUpCase,
    FollowUpAttempt,
    AuditLog
} from '../models/index.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const toPlain = (record) => (
    typeof record?.get === 'function' ? record.get({ plain: true }) : record
);

const dateOnlyToUtc = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        return null;
    }

    return date;
};

const getDateOnly = (date) => date.toISOString().slice(0, 10);

const validatePhone = (phone) => {
    if (typeof phone !== 'string') return false;

    const trimmed = phone.trim();
    const digits = trimmed.replace(/\D/g, '');

    return /^[+]?[-\d\s().]+$/.test(trimmed)
        && digits.length >= 7
        && digits.length <= 15;
};

const validateDueDate = (value) => {
    const date = dateOnlyToUtc(value);

    if (!date) {
        throw createError('A valid estimated due date is required.', 400);
    }

    const today = new Date();
    const todayUtc = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
    );
    const maximum = todayUtc + (42 * 7 * 24 * 60 * 60 * 1000);

    if (date.getTime() < todayUtc || date.getTime() > maximum) {
        throw createError('The estimated due date must be within the next 42 weeks.', 400);
    }

    return value;
};

const validateBirthDate = (value) => {
    const date = dateOnlyToUtc(value);

    if (!date) {
        throw createError('A valid child birth date is required.', 400);
    }

    const today = new Date();
    const todayUtc = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
    );
    const earliest = new Date(todayUtc);
    earliest.setUTCMonth(earliest.getUTCMonth() - 24);

    if (date.getTime() < earliest.getTime() || date.getTime() > todayUtc) {
        throw createError('The child birth date must be within the last 24 months.', 400);
    }

    return value;
};

const validateAuthenticatedHealthWorker = (user) => {
    if (
        !user
        || user.role !== 'HEALTH_WORKER'
        || !user.id
        || !user.clinicId
    ) {
        throw createError(
            'Only an authenticated health worker can perform this action.',
            403
        );
    }
};

const motherIncludes = [
    {
        model: Child,
        as: 'children',
        attributes: ['id', 'birth_date']
    },
    {
        model: Consent,
        as: 'consents',
        attributes: ['id', 'channel', 'given_at', 'withdrawn_at']
    }
];

const presentMother = (record) => {
    const mother = toPlain(record);
    const consents = mother.consents || [];
    const children = mother.children || [];

    return {
        id: mother.id,
        clinic_id: mother.clinic_id,
        full_name: mother.full_name,
        phone: mother.phone,
        expected_due_date: mother.expected_due_date,
        status: mother.status,
        children,
        consent: {
            active: consents.some((consent) => !consent.withdrawn_at),
            records: consents.map((consent) => ({
                id: consent.id,
                channel: consent.channel,
                given_at: consent.given_at,
                withdrawn_at: consent.withdrawn_at
            }))
        },
        created_at: mother.created_at,
        updated_at: mother.updated_at
    };
};

export const registerMother = async (data, authenticatedUser) => {
    validateAuthenticatedHealthWorker(authenticatedUser);

    const {
        full_name,
        phone,
        expected_due_date,
        birth_date,
        consent_given,
        consent_channel
    } = data || {};

    if (
        typeof full_name !== 'string'
        || !full_name.trim()
        || full_name.trim().length > 150
    ) {
        throw createError('Mother name is required and must not exceed 150 characters.', 400);
    }

    if (!validatePhone(phone)) {
        throw createError('A valid phone number is required.', 400);
    }

    if (consent_given !== true) {
        throw createError('Explicit consent is required to register a mother.', 400);
    }

    if (
        typeof consent_channel !== 'string'
        || !['SMS', 'WHATSAPP'].includes(consent_channel.trim().toUpperCase())
    ) {
        throw createError('Consent channel must be SMS or WHATSAPP.', 400);
    }

    const hasDueDate = Boolean(expected_due_date);
    const hasBirthDate = Boolean(birth_date);

    if (hasDueDate === hasBirthDate) {
        throw createError(
            'Provide either an estimated due date or a child birth date, but not both.',
            400
        );
    }

    if (hasDueDate) validateDueDate(expected_due_date);
    if (hasBirthDate) validateBirthDate(birth_date);

    return sequelize.transaction(async (transaction) => {
        const mother = await Mother.create(
            {
                clinic_id: authenticatedUser.clinicId,
                full_name: full_name.trim(),
                phone: phone.trim(),
                expected_due_date: expected_due_date || null,
                status: 'ACTIVE'
            },
            { transaction }
        );

        let child = null;

        if (birth_date) {
            child = await Child.create(
                {
                    mother_id: mother.id,
                    birth_date
                },
                { transaction }
            );
        }

        const consent = await Consent.create(
            {
                mother_id: mother.id,
                channel: consent_channel.trim().toUpperCase(),
                given_at: new Date(),
                given_by: authenticatedUser.id
            },
            { transaction }
        );

        await AuditLog.create(
            {
                user_id: authenticatedUser.id,
                action: 'CREATE',
                entity: 'MOTHER',
                entity_id: mother.id,
                old_value: null,
                new_value: {
                    clinic_id: authenticatedUser.clinicId,
                    status: 'ACTIVE',
                    consent_recorded: true
                }
            },
            { transaction }
        );

        await generateCalendarForMother(mother.id, transaction);

        return {
            message: 'Mother registered successfully.',
            mother: {
                id: mother.id,
                clinic_id: mother.clinic_id,
                full_name: mother.full_name,
                phone: mother.phone,
                expected_due_date: mother.expected_due_date,
                status: mother.status
            },
            child: child ? {
                id: child.id,
                birth_date: child.birth_date
            } : null,
            consent: {
                id: consent.id,
                channel: consent.channel,
                given_at: consent.given_at,
                active: true
            }
        };
    });
};

export const getMothersByClinic = async (clinicId) => {
    const mothers = await Mother.findAll({
        where: { clinic_id: clinicId },
        include: motherIncludes,
        order: [['created_at', 'DESC']]
    });

    return mothers.map(presentMother);
};

export const getMotherById = async (motherId, clinicId) => {
    const mother = await Mother.findOne({
        where: {
            id: motherId,
            clinic_id: clinicId
        },
        include: motherIncludes
    });

    if (!mother) {
        throw createError('Mother record not found.', 404);
    }

    return presentMother(mother);
};

export const updateMother = async (motherId, clinicId, data, authenticatedUser) => {
    validateAuthenticatedHealthWorker(authenticatedUser);

    const allowedFields = ['full_name', 'phone', 'expected_due_date'];
    const updates = {};

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(data || {}, field)) {
            updates[field] = data[field];
        }
    }

    if (Object.keys(updates).length === 0) {
        throw createError('Provide at least one supported field to update.', 400);
    }

    if (
        Object.prototype.hasOwnProperty.call(updates, 'full_name')
        && (
            typeof updates.full_name !== 'string'
            || !updates.full_name.trim()
            || updates.full_name.trim().length > 150
        )
    ) {
        throw createError('Mother name is required and must not exceed 150 characters.', 400);
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'phone') && !validatePhone(updates.phone)) {
        throw createError('A valid phone number is required.', 400);
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'expected_due_date')) {
        validateDueDate(updates.expected_due_date);
    }

    return sequelize.transaction(async (transaction) => {
        const mother = await Mother.findOne({
            where: { id: motherId, clinic_id: clinicId },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!mother) {
            throw createError('Mother record not found.', 404);
        }

        if (mother.status !== 'ACTIVE') throw createError('Archived mother records cannot be edited.', 409);

        const oldValue = {};
        const newValue = {};

        for (const [field, value] of Object.entries(updates)) {
            oldValue[field] = mother[field];
            newValue[field] = field === 'full_name' ? value.trim() : (
                field === 'phone' ? value.trim() : value
            );
        }

        await mother.update(newValue, { transaction });

        if (Object.prototype.hasOwnProperty.call(newValue, 'expected_due_date') && newValue.expected_due_date !== oldValue.expected_due_date) {
            await recalculateAntenatalVisits(mother.id, newValue.expected_due_date, authenticatedUser.id, transaction);
        }

        await AuditLog.create(
            {
                user_id: authenticatedUser.id,
                action: 'UPDATE',
                entity: 'MOTHER',
                entity_id: mother.id,
                old_value: oldValue,
                new_value: newValue
            },
            { transaction }
        );

        return {
            message: 'Mother record updated successfully.',
            mother: {
                id: mother.id,
                clinic_id: mother.clinic_id,
                full_name: mother.full_name,
                phone: mother.phone,
                expected_due_date: mother.expected_due_date,
                status: mother.status
            }
        };
    });
};

export const hasActiveConsent = async (motherId, transaction) => {
    const consent = await Consent.findOne({
        where: {
            mother_id: motherId,
            withdrawn_at: null
        },
        ...(transaction ? { transaction } : {})
    });

    return Boolean(consent);
};

export const withdrawMotherConsent = async (
    motherId,
    clinicId,
    authenticatedUser
) => {
    validateAuthenticatedHealthWorker(authenticatedUser);

    return sequelize.transaction(async (transaction) => {
        const mother = await Mother.findOne({
            where: { id: motherId, clinic_id: clinicId },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!mother) {
            throw createError('Mother record not found.', 404);
        }

        const consent = await Consent.findOne({
            where: {
                mother_id: mother.id,
                withdrawn_at: null
            },
            order: [['given_at', 'DESC']],
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!consent) {
            throw createError('No active consent exists for this mother.', 409);
        }

        const withdrawnAt = new Date();

        await consent.update(
            {
                withdrawn_at: withdrawnAt,
                withdrawn_by: authenticatedUser.id
            },
            { transaction }
        );

        // Archive the record immediately after consent is withdrawn (BR-16).
        await mother.update(
            { status: 'ARCHIVED' },
            { transaction }
        );

        const visits = await Visit.findAll({
            where: { mother_id: mother.id },
            attributes: ['id'],
            transaction
        });

        const visitIds = visits.map((visit) => visit.id);

        if (visitIds.length > 0) {
            await Reminder.update(
                { status: 'cancelled' },
                {
                    where: {
                        visit_id: { [Op.in]: visitIds },
                        status: { [Op.in]: ['scheduled', 'failed'] }
                    },
                    transaction
                }
            );
        }

        await AuditLog.create(
            {
                user_id: authenticatedUser.id,
                action: 'WITHDRAW_CONSENT',
                entity: 'MOTHER',
                entity_id: mother.id,
                old_value: { consent_active: true },
                new_value: {
                    consent_active: false,
                    mother_status: 'ARCHIVED',
                    withdrawn_at: withdrawnAt
                }
            },
            { transaction }
        );

        return {
            message: 'Consent withdrawn successfully. Scheduled reminders have been cancelled.',
            mother_id: mother.id,
            consent_active: false,
            withdrawn_at: withdrawnAt
        };
    });
};


export const addChildBirth = async (motherId, clinicId, birthDate, authenticatedUser) => {
    validateAuthenticatedHealthWorker(authenticatedUser);
    return recordChildBirth(motherId, clinicId, birthDate, authenticatedUser);
};


/**
 * Permanently deletes a mother's personal record when deletion is requested.
 * Audit metadata is retained without the mother's identifier or health details.
 */
export const deleteMotherRecord = async (motherId, clinicId, authenticatedUser) => {
    validateAuthenticatedHealthWorker(authenticatedUser);

    return sequelize.transaction(async (transaction) => {
        const mother = await Mother.findOne({
            where: { id: motherId, clinic_id: clinicId },
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!mother) throw createError('Mother record not found.', 404);

        const visits = await Visit.findAll({
            where: { mother_id: mother.id },
            attributes: ['id'],
            transaction
        });
        const visitIds = visits.map((visit) => visit.id);
        const cases = visitIds.length ? await FollowUpCase.findAll({
            where: { visit_id: { [Op.in]: visitIds } },
            attributes: ['id'],
            transaction
        }) : [];
        const caseIds = cases.map((item) => item.id);
        const children = await Child.findAll({ where: { mother_id: mother.id }, attributes: ['id'], transaction });
        const childIds = children.map((item) => item.id);
        const consents = await Consent.findAll({ where: { mother_id: mother.id }, attributes: ['id'], transaction });
        const consentIds = consents.map((item) => item.id);
        const reminders = visitIds.length ? await Reminder.findAll({
            where: { visit_id: { [Op.in]: visitIds } },
            attributes: ['id'],
            transaction
        }) : [];
        const reminderIds = reminders.map((item) => item.id);

        if (caseIds.length) {
            await FollowUpAttempt.destroy({
                where: { follow_up_case_id: { [Op.in]: caseIds } },
                transaction
            });
            await FollowUpCase.destroy({
                where: { id: { [Op.in]: caseIds } },
                transaction
            });
        }
        if (reminderIds.length) await Reminder.destroy({ where: { id: { [Op.in]: reminderIds } }, transaction });
        if (visitIds.length) await Visit.destroy({ where: { id: { [Op.in]: visitIds } }, transaction });
        if (childIds.length) await Child.destroy({ where: { id: { [Op.in]: childIds } }, transaction });
        if (consentIds.length) await Consent.destroy({ where: { id: { [Op.in]: consentIds } }, transaction });

        // Remove audit payloads that could contain this mother's personal data.
        // Scope by both entity type and entity ID: IDs are generated independently
        // by each table, so an ID collision must not delete another record's audit log.
        const relatedAuditRecords = [
            { entity: 'MOTHER', ids: [mother.id] },
            { entity: 'VISIT', ids: visitIds },
            { entity: 'FOLLOW_UP_CASE', ids: caseIds },
            { entity: 'CHILD', ids: childIds },
            { entity: 'CONSENT', ids: consentIds },
            { entity: 'REMINDER', ids: reminderIds }
        ].filter(({ ids }) => ids.length > 0);

        if (relatedAuditRecords.length) {
            await AuditLog.destroy({
                where: {
                    [Op.or]: relatedAuditRecords.map(({ entity, ids }) => ({
                        entity,
                        entity_id: { [Op.in]: ids }
                    }))
                },
                transaction
            });
        }
        await Mother.destroy({ where: { id: mother.id }, transaction });

        await AuditLog.create({
            user_id: authenticatedUser.id,
            action: 'DELETE_MOTHER_RECORD',
            entity: 'MOTHER',
            entity_id: null,
            old_value: null,
            new_value: { record_deleted: true, clinic_id: clinicId }
        }, { transaction });

        return { message: 'Mother record and associated personal data deleted successfully.' };
    });
};
