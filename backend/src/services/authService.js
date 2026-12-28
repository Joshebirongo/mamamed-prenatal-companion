import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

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
  const user = await User.findOne({
    where: {
      email: normalizedEmail,
    },
    include: [
      {
        model: Role,
        as: 'role',
        attributes: ['id', 'name'],
      },
    ],
  });

  if (!user) {
    throw createError('Invalid email or password.', 401);
  }

  if (!user.is_active) {
    throw createError('This account is inactive.', 403);
  }

  // Check whether the account is locked.
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    throw createError('Account temporarily locked. Try again later.', 423);
  }

  // Reset an expired lock.
  if (user.locked_until) {
    await user.update({
      failed_logins: 0,
      locked_until: null,
    });
  }

  // Verify the password.
  const isPasswordValid = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!isPasswordValid) {
    await AuditLog.create({ user_id: user.id, action: 'LOGIN_FAILED', entity: 'USER', entity_id: user.id });
    const failedAttempts = user.failed_logins + 1;

    const updateData = {
      failed_logins: failedAttempts,
    };

    if (failedAttempts >= MAX_LOGIN_ATTEMPTS) {
      updateData.locked_until = new Date(
        Date.now() + LOCK_DURATION
      );
    }

    await user.update(updateData);

    if (failedAttempts >= MAX_LOGIN_ATTEMPTS) {
      throw createError(
        'Account temporarily locked for 15 minutes.',
        423
      );
    }

    throw createError('Invalid email or password.', 401);
  }

  if (!process.env.JWT_SECRET) {
    throw createError('JWT configuration is missing.', 500);
  }

  await AuditLog.create({ user_id: user.id, action: 'LOGIN_SUCCESS', entity: 'USER', entity_id: user.id });

  // Reset failed login attempts.
  await user.update({
    failed_logins: 0,
    locked_until: null,
  });

  // Generate the authentication token.
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role.name,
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
      role: user.role.name,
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
