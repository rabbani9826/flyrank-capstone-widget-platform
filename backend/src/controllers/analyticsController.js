import { pool } from '../config/db.js';

// Allow only supported date ranges
function getDays(value) {
    const days = Number(value || 7);

    if (![7, 30, 90].includes(days)) {
        return null;
    }

    return days;
}

// GET /api/analytics/overview?days=7
export async function getAnalyticsOverview(req, res) {
    try {
        const tenantId = req.user.id;
        const days = getDays(req.query.days);

        if (!days) {
            return res.status(400).json({
                success: false,
                message: 'Days must be 7, 30, or 90'
            });
        }

        const summaryQuery = `
    WITH ist_bounds AS (
        SELECT
            (
                DATE_TRUNC(
                    'day',
                    NOW() AT TIME ZONE 'Asia/Kolkata'
                ) AT TIME ZONE 'Asia/Kolkata'
            ) AS today_start
    )
    SELECT
        COUNT(s.id)::int AS total_submissions,

        COUNT(s.id) FILTER (
            WHERE s.created_at >= b.today_start
            AND s.created_at < b.today_start + INTERVAL '1 day'
        )::int AS today_submissions,

        (
            SELECT COUNT(*)
            FROM widgets
            WHERE tenant_id = $1
            AND status = 'active'
        )::int AS active_widgets

    FROM submissions s
    CROSS JOIN ist_bounds b
    WHERE s.tenant_id = $1
`;

        const trendQuery = `
    WITH ist_today AS (
        SELECT
            (NOW() AT TIME ZONE 'Asia/Kolkata')::date AS today
    ),
    days AS (
        SELECT
            GENERATE_SERIES(
                (today - ($2::int - 1))::timestamp,
                today::timestamp,
                INTERVAL '1 day'
            ) AS day
        FROM ist_today
    )
    SELECT
        days.day::date AS date,
        COUNT(s.id)::int AS submissions

    FROM days

    LEFT JOIN submissions s
        ON s.tenant_id = $1
        AND s.created_at >= (
            days.day AT TIME ZONE 'Asia/Kolkata'
        )
        AND s.created_at < (
            (days.day + INTERVAL '1 day')
            AT TIME ZONE 'Asia/Kolkata'
        )

    GROUP BY days.day
    ORDER BY days.day
`;

        const [summaryResult, trendResult] = await Promise.all([
            pool.query(summaryQuery, [tenantId]),
            pool.query(trendQuery, [tenantId, days])
        ]);

        return res.status(200).json({
            success: true,
            summary: summaryResult.rows[0],
            daily_trend: trendResult.rows
        });

    } catch (error) {
        console.error('Analytics overview error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch analytics overview'
        });
    }
}

// GET /api/analytics/widgets
export async function getWidgetAnalytics(req, res) {
    try {
        const tenantId = req.user.id;

        const query = `
            SELECT
                w.id AS widget_id,
                w.title,
                w.widget_type,
                w.status,
                COUNT(s.id)::int AS total_submissions
            FROM widgets w
            LEFT JOIN submissions s
                ON s.widget_id = w.id
                AND s.tenant_id = w.tenant_id
            WHERE w.tenant_id = $1
            GROUP BY
                w.id,
                w.title,
                w.widget_type,
                w.status
            ORDER BY total_submissions DESC
        `;

        const result = await pool.query(query, [tenantId]);

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            widgets: result.rows
        });

    } catch (error) {
        console.error('Widget analytics error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch widget analytics'
        });
    }
}

// GET /api/analytics/locations
export async function getLocationAnalytics(req, res) {
    try {
        const tenantId = req.user.id;

        const query = `
            SELECT
                COALESCE(country, 'Unknown') AS country,
                COALESCE(city, 'Unknown') AS city,
                COUNT(*)::int AS total_submissions
            FROM submissions
            WHERE tenant_id = $1
            GROUP BY country, city
            ORDER BY total_submissions DESC
        `;

        const result = await pool.query(query, [tenantId]);

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            locations: result.rows
        });

    } catch (error) {
        console.error('Location analytics error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch location analytics'
        });
    }
}