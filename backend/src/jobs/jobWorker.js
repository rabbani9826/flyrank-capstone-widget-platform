import { pool } from '../config/db.js';
import { processJob } from './jobProcessor.js';

const POLL_INTERVAL = 3000;
const BASE_RETRY_DELAY = 5000;

let workerRunning = false;

// Safely claim one pending job.
// SKIP LOCKED prevents multiple workers claiming the same job.
async function claimNextJob() {
    const result = await pool.query(`
        WITH next_job AS (
            SELECT id
            FROM background_jobs
            WHERE status = 'pending'
              AND next_run_at <= NOW()
            ORDER BY created_at ASC
            FOR UPDATE SKIP LOCKED
            LIMIT 1
        )
        UPDATE background_jobs AS jobs
        SET
            status = 'processing',
            attempts = jobs.attempts + 1
        FROM next_job
        WHERE jobs.id = next_job.id
        RETURNING jobs.*
    `);

    return result.rows[0] || null;
}

// Mark a successfully processed job
async function markJobCompleted(jobId) {
    await pool.query(
        `UPDATE background_jobs
         SET status = 'completed',
             last_error = NULL
         WHERE id = $1`, [jobId]
    );
}

// Handle a failed job
async function handleJobFailure(job, error) {
    const message = error.message || 'Unknown job error';

    if (job.attempts >= job.max_attempts) {
        await pool.query(
            `UPDATE background_jobs
             SET status = 'failed',
                 last_error = $2
             WHERE id = $1`, [job.id, message]
        );

        console.error(
            `ALERT: Job ${job.id} permanently failed after ${job.attempts} attempts.`,
            message
        );

        return;
    }

    const delay = BASE_RETRY_DELAY *
        Math.pow(2, job.attempts - 1);

    const nextRunAt = new Date(Date.now() + delay);

    await pool.query(
        `UPDATE background_jobs
         SET status = 'pending',
             next_run_at = $2,
             last_error = $3
         WHERE id = $1`, [job.id, nextRunAt, message]
    );

    console.warn(
        `Job ${job.id} failed. Retry ${job.attempts + 1} scheduled.`
    );
}

// Process one job
async function runOneJob() {
    const job = await claimNextJob();

    if (!job) {
        return;
    }

    try {
        await processJob(job);
        await markJobCompleted(job.id);

        console.log(`Job ${job.id} completed successfully.`);
    } catch (error) {
        console.error(`Job ${job.id} failed:`, error.message);
        await handleJobFailure(job, error);
    }
}

// Start the background worker
export async function startJobWorker() {
    if (workerRunning) {
        console.log('Background worker is already running.');
        return;
    }

    workerRunning = true;
    console.log('Background job worker started.');

    while (workerRunning) {
        try {
            await runOneJob();
        } catch (error) {
            console.error('Worker error:', error.message);
        }

        await new Promise(resolve =>
            setTimeout(resolve, POLL_INTERVAL)
        );
    }
}

// Stop the worker gracefully
export function stopJobWorker() {
    workerRunning = false;
    console.log('Background job worker stopping...');
}