import { Router } from 'express';

import {
  authenticate,
  authorize,
  authorizeClinic,
} from '../middlewares/authMiddleware.js';
import { Mother, Visit } from '../models/index.js';
import {
  listMotherVisits,
  getClinicVisit,
  changeVisitStatus,
  postponeClinicVisit,
} from '../services/calendarService.js';

const router = Router();

const staff = ['HEALTH_WORKER', 'CLINIC_MANAGER'];
const worker = ['HEALTH_WORKER'];

const clinicGuard = authorizeClinic(async (req) => {
  const visit = await Visit.findByPk(req.params.id, {
    include: [
      {
        model: Mother,
        as: 'mother',
        attributes: ['clinic_id'],
      },
    ],
  });

  return visit?.mother?.clinic_id ?? null;
});

const sendError = (res, error) =>
  res.status(error.statusCode || 500).json({
    status: 'error',
    message: error.message || 'Unexpected error.',
  });

router.use(authenticate, authorize(...staff));

router.get('/mother/:motherId', async (req, res) => {
  try {
    const visits = await listMotherVisits(
      req.params.motherId,
      req.user.clinicId
    );

    return res.json({
      status: 'success',
      data: visits,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

router.get('/:id', clinicGuard, async (req, res) => {
  try {
    const visit = await getClinicVisit(
      req.params.id,
      req.user.clinicId
    );

    return res.json({
      status: 'success',
      data: visit,
    });
  } catch (error) {
    return sendError(res, error);
  }
});

router.patch(
  '/:id/status',
  authorize(...worker),
  clinicGuard,
  async (req, res) => {
    try {
      const visit = await changeVisitStatus(
        req.params.id,
        req.user.clinicId,
        req.body?.status,
        req.user
      );

      return res.json({
        status: 'success',
        data: visit,
      });
    } catch (error) {
      return sendError(res, error);
    }
  }
);

router.post(
  '/:id/postpone',
  authorize(...worker),
  clinicGuard,
  async (req, res) => {
    try {
      const visit = await postponeClinicVisit(
        req.params.id,
        req.user.clinicId,
        req.body?.new_date,
        req.user
      );

      return res.json({
        status: 'success',
        data: visit,
      });
    } catch (error) {
      return sendError(res, error);
    }
  }
);

export default router;
