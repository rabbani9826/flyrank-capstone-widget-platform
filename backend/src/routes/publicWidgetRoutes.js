import express from 'express';

import {
    getPublicWidgetController,
    createPublicSubmissionController
} from '../controllers/publicWidgetController.js';

import {
    publicSubmissionLimiter
} from '../middleware/publicSubmissionLimiter.js';

const router = express.Router();

// Public: no authentication required
router.get('/:id', getPublicWidgetController);

// Public submission with rate limiting
router.post(
    '/:id/submissions',
    publicSubmissionLimiter,
    createPublicSubmissionController
);

export default router;