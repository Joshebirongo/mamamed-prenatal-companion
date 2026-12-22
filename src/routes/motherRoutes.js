import { Router } from 'express';
import {
    createMother,
    listMothers,
    showMother,
    editMother,
    withdrawConsent
} from '../controllers/motherController.js';
import { authenticate, authorize, authorizeClinic } from '../middlewares/authMiddleware.js';
import { Mother } from '../models/index.js';

const router = Router();

const clinicStaff = ['HEALTH_WORKER', 'CLINIC_MANAGER'];
const healthWorkerOnly = ['HEALTH_WORKER'];

const authorizeMotherClinic = authorizeClinic(async (req) => {
    const mother = await Mother.findByPk(req.params.id, {
        attributes: ['clinic_id']
    });

    return mother?.clinic_id ?? null;
});

// All mother endpoints require an authenticated clinic staff member.
router.use(authenticate, authorize(...clinicStaff));

// Health workers can register mothers; clinic and staff IDs come from the JWT.
router.post('/', authorize(...healthWorkerOnly), createMother);

// Health workers and clinic managers can read records from their own clinic.
router.get('/', listMothers);
router.get('/:id', authorizeMotherClinic, showMother);

// Only health workers can edit records or record consent withdrawal.
router.put('/:id', authorize(...healthWorkerOnly), authorizeMotherClinic, editMother);
router.post('/:id/consent/withdraw', authorize(...healthWorkerOnly), authorizeMotherClinic, withdrawConsent);

export default router;
