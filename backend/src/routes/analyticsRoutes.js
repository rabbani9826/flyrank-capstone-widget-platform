import express from 'express';

import { authenticateToken } from '../middleware/authMiddleware.js';

import {
    getAnalyticsOverview,
    getWidgetAnalytics,
    getLocationAnalytics
} from '../controllers/analyticsController.js';

const router = express.Router();

// All analytics endpoints require authentication
router.use(authenticateToken);

router.get('/overview', getAnalyticsOverview);

router.get('/widgets', getWidgetAnalytics);

router.get('/locations', getLocationAnalytics);

export default router;