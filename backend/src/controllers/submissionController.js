import {
    createSubmission,
    getSubmissionsByTenant,
    getSubmissionsByWidget
} from '../models/submissionModel.js';

// Create submission

export async function createSubmissionController(req, res) {
    try {
        const {
            widget_id,
            visitor_data,
            country,
            city
        } = req.body;

        if (!widget_id ||
            !visitor_data ||
            typeof visitor_data !== 'object' ||
            Array.isArray(visitor_data)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Widget ID and valid visitor data are required'
            });
        }

        // Always use the verified JWT tenant ID
        const tenant_id = req.user.id;

        const submission = await createSubmission({
            widget_id,
            tenant_id,
            visitor_data,
            ip_address: req.ip,
            country,
            city
        });

        if (!submission) {
            return res.status(404).json({
                success: false,
                message: 'Widget not found or not accessible'
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Submission created successfully',
            submission
        });

    } catch (error) {
        console.error('Create submission error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to create submission'
        });
    }
}

// Get all tenant submissions
export async function getSubmissionsController(req, res) {
    try {
        const tenant_id = req.user.id;

        const submissions = await getSubmissionsByTenant(tenant_id);

        return res.status(200).json({
            success: true,
            count: submissions.length,
            submissions
        });

    } catch (error) {
        console.error('Get submissions error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve submissions'
        });
    }
}

// Get submissions by widget
export async function getWidgetSubmissionsController(req, res) {
    try {
        const tenant_id = req.user.id;
        const { widgetId } = req.params;

        const submissions = await getSubmissionsByWidget(
            widgetId,
            tenant_id
        );

        return res.status(200).json({
            success: true,
            count: submissions.length,
            submissions
        });

    } catch (error) {
        console.error('Get widget submissions error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve widget submissions'
        });
    }
}