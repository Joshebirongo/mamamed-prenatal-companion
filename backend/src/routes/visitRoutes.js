import { Router } from 'express';

import {
  authenticate,
  authorize,
  authorizeClinic,
  validateNumericId,
} from '../middlewares/authMiddleware.js';
import { Mother, Visit } from '../models/index.js';
import {
  listReminders,
  listClinicAuditLogs,
  processReminders,
  listVisitsToConfirm,
  listUnreachedFollowUps,
  listFollowUps,
  createFollowUpAttempt,
  listMotherVisitsController,
  getVisit,
  updateVisitStatus,
  postponeVisit,
} from '../controllers/visitController.js';

const router = Router();

const staff = ['HEALTH_WORKER', 'CLINIC_MANAGER'];
const worker = ['HEALTH_WORKER'];

const clinicGuard = authorizeClinic(async (req) => {
  const visit = await Visit.findByPk(req.params.id, {
    include: [{
      model: Mother,
      as: 'mother',
      attributes: ['clinic_id'],
    }],
  });

  return visit?.mother?.clinic_id ?? null;
});

router.use(authenticate, authorize(...staff));

router.get('/reminders', listReminders);
router.get('/audit-logs', authorize('CLINIC_MANAGER'), listClinicAuditLogs);
router.post('/reminders/process', authorize(...worker), processReminders);
router.get('/status-to-confirm', listVisitsToConfirm);
router.get('/follow-ups/not-reached', authorize('CLINIC_MANAGER'), listUnreachedFollowUps);
router.get('/follow-ups', listFollowUps);
router.post('/follow-ups/:id/attempts', validateNumericId('id'), authorize(...worker), createFollowUpAttempt);
router.get('/mother/:motherId', validateNumericId('motherId'), listMotherVisitsController);
router.get('/:id', validateNumericId('id'), clinicGuard, getVisit);
router.patch('/:id/status', validateNumericId('id'), authorize(...worker), clinicGuard, updateVisitStatus);
router.post('/:id/postpone', validateNumericId('id'), authorize(...worker), clinicGuard, postponeVisit);

export default router;
