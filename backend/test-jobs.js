import { enqueueJob } from './src/jobs/jobQueue.js';
import { pool } from './src/config/db.js';

async function testJobs() {
    try {
        const successJob = await enqueueJob('demo', {
            message: 'Background job is working!'
        });

        console.log('Demo job created:', successJob.id);

        const failureJob = await enqueueJob(
            'simulate_failure', { message: 'Test automatic retries' },
            3
        );

        console.log('Failure test job created:', failureJob.id);

    } catch (error) {
        console.error('Job test failed:', error.message);
    } finally {
        await pool.end();
    }
}

testJobs();