import { Router } from 'express';

import {
  createMother,
  listMothers,
  showMother,
  editMother,
  withdrawConsent,
} from '../controllers/motherController.js';
import {
  authenticate,
  authorize,
  authorizeClinic,
  validateNumericId,
} from '../middlewares/authMiddleware.js';
import { Mother } from '../models/index.js';
import { addChildBirth, deleteMotherRecord } from '../services/motherService.js';

const router = Router();

const clinicStaff = ['HEALTH_WORKER', 'CLINIC_MANAGER'];
const healthWorkerOnly = ['HEALTH_WORKER'];

const authorizeMotherClinic = authorizeClinic(async (req) => {
  const mother = await Mother.findByPk(req.params.id, {
    attributes: ['clinic_id'],
  });

  return mother?.clinic_id ?? null;
});

// All mother endpoints require an authenticated clinic staff member.
router.use(authenticate, authorize(...clinicStaff));

// Health workers can register mothers; clinic and staff IDs come from the JWT.
router.post('/', authorize(...healthWorkerOnly), createMother);

// Health workers and clinic managers can read records from their own clinic.
router.get('/', listMothers);
router.get('/:id', validateNumericId('id'), authorizeMotherClinic, showMother);

// Only health workers can edit records or withdraw consent.
router.put(
  '/:id',
  validateNumericId('id'),
  authorize(...healthWorkerOnly),
  authorizeMotherClinic,
  editMother
);

router.post(
  '/:id/consent/withdraw',
  validateNumericId('id'),
  authorize(...healthWorkerOnly),
  authorizeMotherClinic,
  withdrawConsent
);

router.delete(
  '/:id',
  validateNumericId('id'),
  authorize(...healthWorkerOnly),
  authorizeMotherClinic,
  async (req, res) => {
    try {
      const result = await deleteMotherRecord(req.params.id, req.user.clinicId, req.user);
      return res.json({ status: 'success', data: result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        status: 'error',
        message: (error.statusCode || 500) < 500 ? error.message : 'An unexpected error occurred.',
      });
    }
  }
);

router.post(
  '/:id/children',
  validateNumericId('id'),
  authorize(...healthWorkerOnly),
  authorizeMotherClinic,
  async (req, res) => {
    try {
      const result = await addChildBirth(
        req.params.id,
        req.user.clinicId,
        req.body?.birth_date,
        req.user
      );

      return res.status(201).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      return res.status(statusCode).json({ status: 'error', message: statusCode < 500 ? error.message : 'An unexpected error occurred.' });
    }
  }
);

export default router;
