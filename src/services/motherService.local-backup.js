import sequelize from '../config/database.js';
import { Mother, Child, Consent } from '../models/index.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

export const registerMother = async (data, authenticatedUser) => {
    const {
        full_name,
        phone,
        expected_due_date,
        birth_date,
        consent_given,
        consent_channel
    } = data;

    // Validate authenticated user
    if (
        !authenticatedUser ||
        authenticatedUser.role !== 'HEALTH_WORKER' ||
        !authenticatedUser.id ||
        !authenticatedUser.clinicId
    ) {
        throw createError(
            'Only an authenticated health worker can register a mother.',
            403
        );
    }

    // Validate required fields
    if (
        typeof full_name !== 'string' ||
        typeof phone !== 'string' ||
        !full_name.trim() ||
        !phone.trim()
    ) {
        throw createError(
            'Mother name and phone number are required.',
            400
        );
    }

    if (consent_given !== true) {
        throw createError(
            'Explicit consent is required to register a mother.',
            400
        );
    }

    if (!['SMS', 'WHATSAPP'].includes(
        consent_channel?.trim().toUpperCase()
    )) {
        throw createError(
            'Consent channel must be SMS or WHATSAPP.',
            400
        );
    }

    // Validate pregnancy or child registration information
    const hasDueDate = Boolean(expected_due_date);
    const hasBirthDate = Boolean(birth_date);

    if (hasDueDate === hasBirthDate) {
        throw createError(
            'Provide either an expected due date or a child birth date.',
            400
        );
    }

    const motherData = {
        clinic_id: authenticatedUser.clinicId,
        full_name: full_name.trim(),
        phone: phone.trim(),
        expected_due_date: expected_due_date || null,
        status: 'ACTIVE'
    };

    // Create mother, child (if applicable), and consent atomically
    return await sequelize.transaction(async (transaction) => {

        const mother = await Mother.create(motherData, {
            transaction
        });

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

        return {
            message: 'Mother registered successfully.',
            mother,
            child,
            consent
        };
    });
};