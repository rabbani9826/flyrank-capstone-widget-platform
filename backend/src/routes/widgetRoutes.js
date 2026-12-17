import express from 'express';

import {
    createWidgetController,
    getWidgetsController,
    getWidgetController,
    updateWidgetController,
    deleteWidgetController
} from '../controllers/widgetController.js';

import {
    authenticateToken
} from '../middleware/authMiddleware.js';

const router = express.Router();

// All widget routes require JWT authentication
router.use(authenticateToken);

// Create widget
router.post('/', createWidgetController);

// Get all widgets
router.get('/', getWidgetsController);

// Get widget by ID
router.get('/:id', getWidgetController);

// Update widget
router.put('/:id', updateWidgetController);

// Delete widget
router.delete('/:id', deleteWidgetController);

export default router;