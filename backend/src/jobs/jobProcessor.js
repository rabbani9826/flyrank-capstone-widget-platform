export async function processJob(job) {
    console.log(`Processing job: ${job.id}`);
    console.log(`Job type: ${job.job_type}`);

    switch (job.job_type) {
        case 'demo':
            {
                console.log('Demo job payload:', job.payload);
                return { success: true };
            }

        case 'simulate_failure':
            {
                throw new Error('This is a deliberate test failure');
            }

        case 'submission_received':
            {
                console.log(
                    'New visitor submission received:',
                    job.payload.submission_id
                );

                console.log(
                    'Widget:',
                    job.payload.widget_id
                );

                // Notification or webhook integration can be added here.
                return { success: true };
            }

        default:
            {
                throw new Error(
                    `Unsupported job type: ${job.job_type}`
                );
            }
    }
}