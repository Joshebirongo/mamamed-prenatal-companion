import bcrypt from 'bcrypt';
import sequelize from '../config/database.js';
import { Role, User } from '../models/index.js';

const roles = [
  ['SYSTEM_ADMIN', 'Platform administrator'],
  ['CLINIC_MANAGER', 'Clinic manager'],
  ['HEALTH_WORKER', 'Midwife or health worker'],
  ['NGO_OFFICER', 'NGO reporting officer (version 2)'],
];

try {
  await sequelize.authenticate();
  await sequelize.transaction(async (transaction) => {
    for (const [name, description] of roles) {
      await Role.findOrCreate({
        where: { name },
        defaults: { name, description },
        transaction,
      });
    }

    const adminRole = await Role.findOne({ where: { name: 'SYSTEM_ADMIN' }, transaction });
    const existingAdmin = await User.findOne({ where: { role_id: adminRole.id }, transaction });
    if (!existingAdmin) {
      const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const password = process.env.ADMIN_PASSWORD;
      if (!email || !password || password.length < 12) {
        throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) to create the first administrator.');
      }
      await User.create({
        role_id: adminRole.id,
        clinic_id: null,
        email,
        password_hash: await bcrypt.hash(password, 12),
        is_active: true,
        must_change_password: true,
      }, { transaction });
      console.log('Initial system administrator created. Change the password at first login.');
    } else {
      console.log('A system administrator already exists; no account was created.');
    }
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
