import { pool } from '../config/db.js';

// Create a submission only if the widget belongs to the tenant
export async function createSubmission(submissionData) {
    const {
        widget_id,
        tenant_id,
        visitor_data,
        ip_address,
        country,
        city
    } = submissionData;

    const query = `
        INSERT INTO submissions (
            widget_id,
            tenant_id,
            visitor_data,
            ip_address,
            country,
            city
        )
        SELECT
            $1, $2, $3::jsonb, $4, $5, $6
        FROM widgets
        WHERE id = $1
        AND tenant_id = $2
        RETURNING *
    `;

    const values = [
        widget_id,
        tenant_id,
        JSON.stringify(visitor_data),
        ip_address || null,
        country || null,
        city || null
    ];

    const result = await pool.query(query, values);

    // No row means the widget doesn't belong to this tenant
    return result.rows[0] || null;
}

// Get all submissions belonging to a tenant
export async function getSubmissionsByTenant(tenantId) {
    const query = `
        SELECT *
        FROM submissions
        WHERE tenant_id = $1
        ORDER BY created_at DESC
    `;

    const result = await pool.query(query, [tenantId]);

    return result.rows;
}

// Get submissions belonging to a specific tenant and widget
export async function getSubmissionsByWidget(widgetId, tenantId) {
    const query = `
        SELECT *
        FROM submissions
        WHERE widget_id = $1
        AND tenant_id = $2
        ORDER BY created_at DESC
    `;

    const result = await pool.query(query, [
        widgetId,
        tenantId
    ]);

    return result.rows;
}