import { pool } from '../config/db.js';

// Create a widget
export async function createWidget(tenantId, widgetData) {
    const {
        title,
        description,
        widget_type,
        fields = [],
        button_text = 'Submit'
    } = widgetData;

    const query = `
        INSERT INTO widgets
        (tenant_id, title, description, widget_type, fields, button_text)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
    `;

    const values = [
        tenantId,
        title,
        description || null,
        widget_type,
        JSON.stringify(fields),
        button_text
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
}

// Get all widgets belonging to a user
export async function getWidgets(tenantId) {
    const query = `
        SELECT *
        FROM widgets
        WHERE tenant_id = $1
        ORDER BY created_at DESC
    `;

    const result = await pool.query(query, [tenantId]);
    return result.rows;
}

// Get a single widget
export async function getWidgetById(widgetId, tenantId) {
    const query = `
        SELECT *
        FROM widgets
        WHERE id = $1 AND tenant_id = $2
    `;

    const result = await pool.query(query, [
        widgetId,
        tenantId
    ]);

    return result.rows[0] || null;
}

// Update a widget
export async function updateWidget(widgetId, tenantId, widgetData) {
    const {
        title,
        description,
        widget_type,
        fields,
        button_text,
        status
    } = widgetData;

    const query = `
        UPDATE widgets
        SET
            title = COALESCE($3, title),
            description = COALESCE($4, description),
            widget_type = COALESCE($5, widget_type),
            fields = COALESCE($6::jsonb, fields),
            button_text = COALESCE($7, button_text),
            status = COALESCE($8, status),
            updated_at = NOW()
        WHERE id = $1 AND tenant_id = $2
        RETURNING *
    `;

    const values = [
        widgetId,
        tenantId,
        title !== undefined ? title : null,
        description !== undefined ? description : null,
        widget_type !== undefined ? widget_type : null,
        fields === undefined ? null : JSON.stringify(fields),
        button_text !== undefined ? button_text : null,
        status !== undefined ? status : null
    ];


    const result = await pool.query(query, values);
    return result.rows[0] || null;
}

// Delete a widget
export async function deleteWidget(widgetId, tenantId) {
    const query = `
        DELETE FROM widgets
        WHERE id = $1 AND tenant_id = $2
        RETURNING *
    `;

    const result = await pool.query(query, [
        widgetId,
        tenantId
    ]);

    return result.rows[0] || null;
}