import { pool } from '../config/db.js';
import { createSubmission } from '../models/submissionModel.js';
import { getGeoLocation } from '../services/geoLocationService.js';
import { enqueueJob } from '../jobs/jobQueue.js';

// Get a public widget by ID
export async function getPublicWidgetController(req, res) {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT id, title, description, widget_type,
                    fields, button_text, status
             FROM widgets
             WHERE id = $1 AND status = 'active'`, [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Widget not found or inactive'
            });
        }

        return res.status(200).json({
            success: true,
            widget: result.rows[0]
        });

    } catch (error) {
        console.error('Get public widget error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to load widget'
        });
    }
}

// Accept a public visitor submission
export async function createPublicSubmissionController(req, res) {
    try {
        const { id } = req.params;
        const { visitor_data, honeypot } = req.body || {};

        // Validate visitor data
        if (!visitor_data ||
            typeof visitor_data !== 'object' ||
            Array.isArray(visitor_data) ||
            Object.keys(visitor_data).length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Valid visitor data is required'
            });
        }

        // Spam protection using honeypot
        if (
            honeypot !== undefined &&
            honeypot !== null &&
            honeypot !== ''
        ) {
            return res.status(400).json({
                success: false,
                message: 'Spam submission detected'
            });
        }

        // Verify widget and obtain its actual owner
        const result = await pool.query(
            `SELECT id, tenant_id
             FROM widgets
             WHERE id = $1 AND status = 'active'`, [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Widget not found or inactive'
            });
        }

        const widget = result.rows[0];

        // Obtain visitor location.
        // Geolocation failure must not block submission.
        const location = await getGeoLocation(req.ip);

        // Save submission first
        const submission = await createSubmission({
            widget_id: widget.id,
            tenant_id: widget.tenant_id,
            visitor_data,
            ip_address: req.ip,
            country: location.country,
            city: location.city
        });

        if (!submission) {
            return res.status(404).json({
                success: false,
                message: 'Widget not found or inactive'
            });
        }

        // Enqueue background work after successful database save.
        // Queue failure must not undo the visitor submission.
        try {
            const job = await enqueueJob('submission_received', {
                submission_id: submission.id,
                widget_id: widget.id,
                tenant_id: widget.tenant_id
            });

            console.log(
                `Submission notification job queued: ${job.id}`
            );
        } catch (jobError) {
            console.error(
                'Could not enqueue submission job:',
                jobError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: 'Submission received successfully',
            submission: {
                id: submission.id,
                created_at: submission.created_at,
                country: submission.country,
                city: submission.city
            }
        });

    } catch (error) {
        console.error('Public submission error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to submit response'
        });
    }
}