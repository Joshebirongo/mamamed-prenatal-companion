import { Router } from 'express';
import { getWelcome } from '../controllers/apiController.js';
import authenticationRoutes from './authenticationRoutes.js';
import motherRoutes from './motherRoutes.js';
import visitRoutes from './visitRoutes.js';
import administrationRoutes from './administrationRoutes.js';

const router = Router();

// API welcome route
router.get('/', getWelcome);

// Authentication routes
router.use('/auth', authenticationRoutes);

// Mother registration, retrieval and consent management
router.use('/mothers', motherRoutes);
router.use('/visits', visitRoutes);
router.use('/', administrationRoutes);

export default router;
