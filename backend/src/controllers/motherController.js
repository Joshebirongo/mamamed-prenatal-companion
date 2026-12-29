import { AuditLog } from '../models/index.js';
import {
    registerMother,
    getMothersByClinic,
    getMotherById,
    updateMother,
    withdrawMotherConsent,
    addChildBirth,
    deleteMotherRecord
} from '../services/motherService.js';

const sendError = (res, error) => res.status(error.statusCode || 500).json({
    status: 'error',
    message: error.message || 'An unexpected error occurred.'
});

// Register a mother with explicit consent.
export const createMother = async (req, res) => {
    try {
        const result = await registerMother(req.body, req.user);

        return res.status(201).json({
            status: 'success',
            data: result
        });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            status: 'error',
            message: statusCode < 500 ? error.message : 'An unexpected error occurred.'
        });
    }
};

// List only the mothers belonging to the authenticated user's clinic.
export const listMothers = async (req, res) => {
    try {
        const mothers = await getMothersByClinic(req.user.clinicId);
        await AuditLog.create({ user_id: req.user.id, action: 'VIEW_MOTHERS', entity: 'MOTHER_LIST' });

        return res.status(200).json({
            status: 'success',
            data: mothers
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Retrieve one mother from the authenticated user's clinic.
export const showMother = async (req, res) => {
    try {
        const mother = await getMotherById(req.params.id, req.user.clinicId);
        await AuditLog.create({ user_id: req.user.id, action: 'VIEW_MOTHER', entity: 'MOTHER', entity_id: req.params.id });

        return res.status(200).json({
            status: 'success',
            data: mother
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Update permitted mother record fields.
export const editMother = async (req, res) => {
    try {
        const result = await updateMother(
            req.params.id,
            req.user.clinicId,
            req.body,
            req.user
        );

        return res.status(200).json({
            status: 'success',
            data: result
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Record consent withdrawal requested by the mother.
export const withdrawConsent = async (req, res) => {
    try {
        const result = await withdrawMotherConsent(
            req.params.id,
            req.user.clinicId,
            req.user
        );

        return res.status(200).json({
            status: 'success',
            data: result
        });
    } catch (error) {
        return sendError(res, error);
    }
};


// Delete a mother record and its associated data.
export const deleteMother = async (req, res) => {
    try {
        const result = await deleteMotherRecord(req.params.id, req.user.clinicId, req.user);
        return res.status(200).json({ status: 'success', data: result });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            status: 'error',
            message: statusCode < 500 ? error.message : 'An unexpected error occurred.'
        });
    }
};

// Register a child's birth date for an existing mother.
export const registerChildBirth = async (req, res) => {
    try {
        const result = await addChildBirth(
            req.params.id,
            req.user.clinicId,
            req.body?.birth_date,
            req.user
        );
        return res.status(201).json({ status: 'success', data: result });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        return res.status(statusCode).json({
            status: 'error',
            message: statusCode < 500 ? error.message : 'An unexpected error occurred.'
        });
    }
};
