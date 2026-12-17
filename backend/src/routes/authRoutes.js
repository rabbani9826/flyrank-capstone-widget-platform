import express from 'express';

import {
    register,
    login,
    getMe
} from '../controllers/authController.js';

import {
    authenticateToken
} from '../middleware/authMiddleware.js';

import {
    loginLimiter
} from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

router.post('/register', register);

router.post('/login', loginLimiter, login);

router.get('/me', authenticateToken, getMe);

export default router;