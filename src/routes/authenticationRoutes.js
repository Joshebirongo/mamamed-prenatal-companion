import { Router } from 'express';
import { loginUser } from '../controllers/authentication/authController.js';
import { updatePassword } from '../controllers/authentication/passwordController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// Staff login
router.post('/login', loginUser);

// Change password (authenticated users only)
router.post('/change-password', authenticate, updatePassword);

export default router;