import { Router } from 'express';
import { getWelcome } from '../controllers/apiController.js';
import authenticationRoutes from './authenticationRoutes.js';

const router = Router();

// API welcome route
router.get('/', getWelcome);

// Authentication routes
router.use('/auth', authenticationRoutes);

export default router;