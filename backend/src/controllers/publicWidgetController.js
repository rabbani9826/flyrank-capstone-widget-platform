import { pool } from '../config/db.js';
import { createSubmission } from '../models/submissionModel.js';
import { getGeoLocation } from '../services/geoLocationService.js';
import { enqueueJob } from '../jobs/jobQueue.js';

// Identify rating fields using their type, name, or label
function isRatingField(field) {
    if (!field) {
        return false;
    }

    const name = String(field.name || '').toLowerCase();
    const label = String(field.label || '').toLowerCase();
    const type = String(field.type || '').toLowerCase();

    return (
        type === 'rating' ||
        name === 'rating' ||
        label.includes('rating') ||
        label.includes('stars')
    );
}

// Validate visitor data against configured widget fields
function validateVisitorData(fields, visitorData) {
    if (!Array.isArray(fields)) {
        return {
            valid: false,
            message: 'Widget field configuration is invalid'
        };
    }

    const cleanData = {};

    for (const field of fields) {
        if (!field || !field.name) {
            continue;
        }

        const name = field.name;
        const value = visitorData[name];
        const label = field.label || name;
        const type = String(field.type || '').toLowerCase();

        // Required field validation
        if (
            field.required &&
            (
                value === undefined ||
                value === null ||
                String(value).trim() === ''
            )
        ) {
            return {
                valid: false,
                message: label + ' is required'
            };
        }

        // Skip empty optional fields
        if (
            value === undefined ||
            value === null ||
            value === ''
        ) {
            continue;
        }

        // Reject objects and arrays
        if (
            typeof value === 'object' ||
            typeof value === 'function'
        ) {
            return {
                valid: false,
                message: label + ' has an invalid value'
            };
        }

        // Rating must be an integer between 1 and 5
        if (isRatingField(field)) {
            const rating = Number(value);

            if (!Number.isInteger(rating) ||
                rating < 1 ||
                rating > 5
            ) {
                return {
                    valid: false,
                    message: label + ' must be an integer between 1 and 5'
                };
            }

            cleanData[name] = rating;
            continue;
        }

        // Email validation
        if (type === 'email') {
            const email = String(value).trim();

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return {
                    valid: false,
                    message: label + ' must be a valid email address'
                };
            }

            cleanData[name] = email;
            continue;
        }

        // Other number fields
        if (type === 'number') {
            const number = Number(value);

            if (!Number.isFinite(number)) {
                return {
                    valid: false,
                    message: label + ' must be a valid number'
                };
            }

            cleanData[name] = number;
            continue;
        }

        // Text and textarea fields
        cleanData[name] = String(value).trim();
    }

    return {
        valid: true,
        data: cleanData
    };
}

// Get a public widget by ID
export async function getPublicWidgetController(req, res) {
    try {
        const id = req.params.id;

        const result = await pool.query(
            `SELECT
                id,
                title,
                description,
                widget_type,
                fields,
                button_text,
                status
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
        const id = req.params.id;
        const body = req.body || {};

        const visitor_data = body.visitor_data;
        const honeypot = body.honeypot;

        // Validate visitor data structure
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

        // Honeypot spam protection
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

        // Retrieve widget and its actual owner
        const result = await pool.query(
            `SELECT id, tenant_id, fields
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

        // Validate submitted values against configured fields
        const validation = validateVisitorData(
            widget.fields,
            visitor_data
        );

        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                message: validation.message
            });
        }

        // Get visitor location.
        // Geolocation failure must not block submission.
        let location = {
            country: null,
            city: null
        };

        try {
            const geoResult = await getGeoLocation(req.ip);

            if (geoResult) {
                location = {
                    country: geoResult.country || null,
                    city: geoResult.city || null
                };
            }
        } catch (geoError) {
            console.error(
                'Geolocation lookup failed:',
                geoError.message
            );
        }

        // Save validated submission
        const submission = await createSubmission({
            widget_id: widget.id,
            tenant_id: widget.tenant_id,
            visitor_data: validation.data,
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

        // Queue background work after successful database save.
        // Queue failure must not undo the visitor submission.
        try {
            const job = await enqueueJob('submission_received', {
                submission_id: submission.id,
                widget_id: widget.id,
                tenant_id: widget.tenant_id
            });

            console.log(
                'Submission notification job queued: ' + job.id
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