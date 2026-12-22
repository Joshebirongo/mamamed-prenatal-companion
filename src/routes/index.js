import { Router } from 'express';
import { getWelcome } from '../controllers/apiController.js';
import authenticationRoutes from './authenticationRoutes.js';
import motherRoutes from './motherRoutes.js';

const router = Router();

// API welcome route
router.get('/', getWelcome);

// Authentication routes
router.use('/auth', authenticationRoutes);

// Mother registration, retrieval and consent management
router.use('/mothers', motherRoutes);

export default router;
