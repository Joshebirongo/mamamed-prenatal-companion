import { Router } from 'express';
import { getWelcome } from '../controllers/apiController.js';

const router = Router();

// API welcome route
router.get('/', (req, res) => {
    res.status(200).json({
        message: 'Welcome to MamaMed API'
    });
    router.get('/', getWelcome);
});

export default router;
