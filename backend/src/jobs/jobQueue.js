import { pool } from '../config/db.js';

// Add a new job to PostgreSQL
export async function enqueueJob(
    jobType,
    payload = {},
    maxAttempts = 5
) {
    if (!jobType || typeof jobType !== 'string') {
        throw new Error('A valid job type is required');
    }

    if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
        throw new Error('maxAttempts must be a positive integer');
    }

    const result = await pool.query(
        `INSERT INTO background_jobs (
            job_type,
            payload,
            max_attempts
        )
        VALUES ($1, $2::jsonb, $3)
        RETURNING *`, [jobType, JSON.stringify(payload), maxAttempts]
    );

    return result.rows[0];
}