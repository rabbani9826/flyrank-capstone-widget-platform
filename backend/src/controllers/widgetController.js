import {
    createWidget,
    getWidgets,
    getWidgetById,
    updateWidget,
    deleteWidget
} from '../models/widgetModel.js';

// Reusable validation functions
function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0;
}

function validateFields(fields) {
    if (!Array.isArray(fields)) {
        return 'Fields must be an array';
    }

    for (let i = 0; i < fields.length; i++) {
        const field = fields[i];

        if (!field || typeof field !== 'object' || Array.isArray(field)) {
            return `Field at position ${i} must be an object`;
        }

        if (!isNonEmptyString(field.name)) {
            return `Field at position ${i} must have a valid name`;
        }

        if (!isNonEmptyString(field.type)) {
            return `Field at position ${i} must have a valid type`;
        }

        if (
            field.label !== undefined &&
            typeof field.label !== 'string'
        ) {
            return `Field label at position ${i} must be a string`;
        }

        if (
            field.required !== undefined &&
            typeof field.required !== 'boolean'
        ) {
            return `Field required at position ${i} must be true or false`;
        }
    }

    return null;
}

// Create widget

// Create widget
export async function createWidgetController(req, res) {
    try {
        const { title, widget_type } = req.body;

        // Validate title
        if (typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Title is required and must be a non-empty string'
            });
        }

        // Validate widget type
        const allowedTypes = ['contact', 'feedback'];

        if (
            typeof widget_type !== 'string' ||
            !allowedTypes.includes(widget_type.trim().toLowerCase())
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid widget_type. Allowed types: contact, feedback'
            });
        }

        const widget = await createWidget(req.user.id, {
            ...req.body,
            title: title.trim(),
            widget_type: widget_type.trim().toLowerCase()
        });

        return res.status(201).json({
            success: true,
            message: 'Widget created successfully',
            widget
        });

    } catch (error) {
        console.error('Create widget error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to create widget'
        });
    }
}

// Get all widgets
export async function getWidgetsController(req, res) {
    try {
        const widgets = await getWidgets(req.user.id);

        return res.status(200).json({
            success: true,
            count: widgets.length,
            widgets
        });

    } catch (error) {
        console.error('Get widgets error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch widgets'
        });
    }
}

// Get widget by ID
export async function getWidgetController(req, res) {
    try {
        const widget = await getWidgetById(
            req.params.id,
            req.user.id
        );

        if (!widget) {
            return res.status(404).json({
                success: false,
                message: 'Widget not found'
            });
        }

        return res.status(200).json({
            success: true,
            widget
        });

    } catch (error) {
        console.error('Get widget error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch widget'
        });
    }
}

// Update widget
export async function updateWidgetController(req, res) {
    try {
        const data = req.body || {};

        const allowedFields = [
            'title',
            'description',
            'widget_type',
            'fields',
            'button_text',
            'status'
        ];

        const providedFields = Object.keys(data);

        if (providedFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least one field to update'
            });
        }

        const invalidFields = providedFields.filter(
            key => !allowedFields.includes(key)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Unsupported fields: ${invalidFields.join(', ')}`
            });
        }

        if (
            data.title !== undefined &&
            !isNonEmptyString(data.title)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Title must be a non-empty string'
            });
        }

        if (
            data.widget_type !== undefined &&
            !isNonEmptyString(data.widget_type)
        ) {
            return res.status(400).json({
                success: false,
                message: 'widget_type must be a non-empty string'
            });
        }

        if (
            data.description !== undefined &&
            data.description !== null &&
            typeof data.description !== 'string'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Description must be a string'
            });
        }

        if (
            data.button_text !== undefined &&
            !isNonEmptyString(data.button_text)
        ) {
            return res.status(400).json({
                success: false,
                message: 'button_text must be a non-empty string'
            });
        }

        if (data.fields !== undefined) {
            const fieldsError = validateFields(data.fields);

            if (fieldsError) {
                return res.status(400).json({
                    success: false,
                    message: fieldsError
                });
            }
        }

        if (
            data.status !== undefined &&
            !isNonEmptyString(data.status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Status must be a non-empty string'
            });
        }

        const cleanedData = {...data };

        if (typeof cleanedData.title === 'string') {
            cleanedData.title = cleanedData.title.trim();
        }

        if (typeof cleanedData.widget_type === 'string') {
            cleanedData.widget_type = cleanedData.widget_type.trim();
        }

        if (typeof cleanedData.button_text === 'string') {
            cleanedData.button_text = cleanedData.button_text.trim();
        }

        const widget = await updateWidget(
            req.params.id,
            req.user.id,
            cleanedData
        );

        if (!widget) {
            return res.status(404).json({
                success: false,
                message: 'Widget not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Widget updated successfully',
            widget
        });

    } catch (error) {
        console.error('Update widget error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to update widget'
        });
    }
}

// Delete widget
export async function deleteWidgetController(req, res) {
    try {
        const widget = await deleteWidget(
            req.params.id,
            req.user.id
        );

        if (!widget) {
            return res.status(404).json({
                success: false,
                message: 'Widget not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Widget deleted successfully',
            widget
        });

    } catch (error) {
        console.error('Delete widget error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to delete widget'
        });
    }
}