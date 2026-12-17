import express from 'express';

import {
    createSubmissionController,
    getSubmissionsController,
    getWidgetSubmissionsController
} from '../controllers/submissionController.js';

import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication for now
router.use(authenticateToken);

// Create submission
router.post('/', createSubmissionController);

// Get all submissions for logged-in tenant
router.get('/', getSubmissionsController);

// Get submissions by widget ID
router.get('/widget/:widgetId', getWidgetSubmissionsController);

export default router;