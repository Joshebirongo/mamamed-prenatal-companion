import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import sequelize from '../config/database.js';
import { User, Role, AuditLog } from '../models/index.js';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION = 15 * 60 * 1000;

const createError = (message, statusCode) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

export const login = async (email, password) => {
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw createError('A valid email and password are required.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Serialize login attempts for the same account. The row lock ensures that
  // concurrent failures cannot overwrite one another's counter increments.
  const result = await sequelize.transaction(async (transaction) => {
    // Lock only the users row. PostgreSQL cannot apply FOR UPDATE to the
    // nullable side of the LEFT JOIN Sequelize creates for the role include.
    const user = await User.findOne({
      where: { email: normalizedEmail },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!user) {
      return { error: createError('Invalid email or password.', 401) };
    }

    if (!user.is_active) {
      return { error: createError('This account is inactive.', 403) };
    }

    const role = await Role.findByPk(user.role_id, {
      attributes: ['id', 'name'],
      transaction,
    });

    if (!role) {
      return { error: createError('User role is not configured.', 500) };
    }

    const now = new Date();
    if (user.locked_until && new Date(user.locked_until) > now) {
      return { error: createError('Account temporarily locked. Try again later.', 423) };
    }

    const previousAttempts = user.locked_until ? 0 : Number(user.failed_logins || 0);
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      const failedAttempts = previousAttempts + 1;
      const updateData = {
        failed_logins: failedAttempts,
        locked_until: failedAttempts >= MAX_LOGIN_ATTEMPTS
          ? new Date(Date.now() + LOCK_DURATION)
          : null,
      };

      await user.update(updateData, { transaction });
      await AuditLog.create({
        user_id: user.id,
        action: 'LOGIN_FAILED',
        entity: 'USER',
        entity_id: user.id,
      }, { transaction });

      return {
        error: createError(
          failedAttempts >= MAX_LOGIN_ATTEMPTS
            ? 'Account temporarily locked for 15 minutes.'
            : 'Invalid email or password.',
          failedAttempts >= MAX_LOGIN_ATTEMPTS ? 423 : 401
        ),
      };
    }

    if (!process.env.JWT_SECRET) {
      return { error: createError('JWT configuration is missing.', 500) };
    }

    await user.update({ failed_logins: 0, locked_until: null }, { transaction });
    await AuditLog.create({
      user_id: user.id,
      action: 'LOGIN_SUCCESS',
      entity: 'USER',
      entity_id: user.id,
    }, { transaction });

    return { user, role };
  });

  // Throw only after the transaction commits, otherwise Sequelize would roll
  // back the failed-login counter and audit record along with the HTTP error.
  if (result.error) {
    throw result.error;
  }

  const { user, role } = result;
  const token = jwt.sign(
    {
      id: user.id,
      role: role.name,
      clinicId: user.clinic_id,
      mustChangePassword: user.must_change_password,
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: role.name,
      clinic_id: user.clinic_id,
      must_change_password: user.must_change_password,
    },
  };
};

// Change a user's password.
export const changePassword = async (
  userId,
  currentPassword,
  newPassword
) => {
  if (!currentPassword || !newPassword) {
    throw createError(
      'Current password and new password are required.',
      400
    );
  }

  if (newPassword.length < 8) {
    throw createError(
      'New password must contain at least 8 characters.',
      400
    );
  }

  const user = await User.findByPk(userId, {
    include: [
      {
        model: Role,
        as: 'role',
        attributes: ['id', 'name'],
      },
    ],
  });

  if (!user) {
    throw createError('User not found.', 404);
  }

  if (!user.is_active) {
    throw createError('This account is inactive.', 403);
  }

  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.password_hash
  );

  if (!isPasswordValid) {
    throw createError('Current password is incorrect.', 401);
  }

  const isSamePassword = await bcrypt.compare(
    newPassword,
    user.password_hash
  );

  if (isSamePassword) {
    throw createError(
      'New password must be different from the current password.',
      400
    );
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 12);

  await user.update({
    password_hash: newPasswordHash,
    must_change_password: false,
    failed_logins: 0,
    locked_until: null,
  });

  await AuditLog.create({ user_id: user.id, action: 'CHANGE_PASSWORD', entity: 'USER', entity_id: user.id });

  if (!process.env.JWT_SECRET) {
    throw createError('JWT configuration is missing.', 500);
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role.name,
      clinicId: user.clinic_id,
      mustChangePassword: false,
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  return {
    message: 'Password changed successfully.',
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role.name,
      clinic_id: user.clinic_id,
      must_change_password: false,
    },
  };
};
