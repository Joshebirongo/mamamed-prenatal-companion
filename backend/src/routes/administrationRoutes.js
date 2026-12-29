import { Router } from 'express';
import { authenticate, authorize, validateNumericId } from '../middlewares/authMiddleware.js';
import {
  handleAdminClinicsGet0,
  handleAdminClinicsPost1,
  handleAdminClinicsIdPatch2,
  handleAdminUsersGet3,
  handleAdminUsersPost4,
  handleAdminUsersIdPatch5,
  handleAdminCalendarrulesGet6,
  handleAdminCalendarrulesPost7,
  handleAdminCalendarrulesIdPatch8,
  handleAdminSettingsGet9,
  handleAdminSettingsPatch10,
  handleAdminAuditlogsGet11,
  handleStaffGet12,
  handleStaffPost13,
  handleStaffIdPatch14
} from '../controllers/administrationController.js';

const router = Router();
const admin = ['SYSTEM_ADMIN'];
const manager = ['CLINIC_MANAGER'];
router.use(authenticate);

// Platform administration. No endpoint in this router reads mother records.
router.get('/admin/clinics', authorize(...admin), handleAdminClinicsGet0);

router.post('/admin/clinics', authorize(...admin), handleAdminClinicsPost1);

router.patch('/admin/clinics/:id', authorize(...admin), validateNumericId('id'), handleAdminClinicsIdPatch2);

router.get('/admin/users', authorize(...admin), handleAdminUsersGet3);

) => {
  if (!validEmail(email)) throw fail('A valid email address is required.');
  const role = await Role.findOne({ where: { name: roleName } });
  if (!role) throw fail(`Role ${roleName} is not configured. Run the role seed script first.`, 500);
  if (roleName === 'HEALTH_WORKER' || roleName === 'CLINIC_MANAGER') {
    if (!clinicId) throw fail('A clinic is required for this account.');
    const clinic = await Clinic.findByPk(clinicId);
    if (!clinic || !clinic.is_active) throw fail('The selected clinic does not exist or is inactive.', 404);
  } else if (clinicId) {
    throw fail('This account role must not be assigned to a clinic.');
  }
  const temporaryPassword = makeTemporaryPassword();
  const user = await User.create({
    role_id: role.id,
    clinic_id: clinicId || null,
    email: email.trim().toLowerCase(),
    password_hash: await bcrypt.hash(temporaryPassword, 12),
    is_active: true,
    must_change_password: true,
  });
  await writeAudit(actorId, 'CREATE', entity, user.id, null, {
    email: user.email, role: roleName, clinic_id: user.clinic_id, is_active: true,
  });
  return {
    user: { id: user.id, email: user.email, role: roleName, clinic_id: user.clinic_id, must_change_password: true },
    temporary_password: temporaryPassword,
  };
};

router.post('/admin/users', authorize(...admin), handleAdminUsersPost4);

router.patch('/admin/users/:id', authorize(...admin), validateNumericId('id'), handleAdminUsersIdPatch5);

router.get('/admin/calendar-rules', authorize(...admin), handleAdminCalendarrulesGet6);

router.post('/admin/calendar-rules', authorize(...admin), handleAdminCalendarrulesPost7);

router.patch('/admin/calendar-rules/:id', authorize(...admin), validateNumericId('id'), handleAdminCalendarrulesIdPatch8);

router.get('/admin/settings', authorize(...admin), handleAdminSettingsGet9);

router.patch('/admin/settings', authorize(...admin), handleAdminSettingsPatch10);

// Audit output intentionally excludes old_value/new_value and all patient fields.
router.get('/admin/audit-logs', authorize(...admin), handleAdminAuditlogsGet11);

// Clinic managers can manage only HEALTH_WORKER accounts in their own clinic.
router.get('/staff', authorize(...manager), handleStaffGet12);

router.post('/staff', authorize(...manager), handleStaffPost13);

router.patch('/staff/:id', authorize(...manager), validateNumericId('id'), handleStaffIdPatch14);

export default router;
