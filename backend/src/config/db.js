import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;

const currentFile = fileURLToPath(
    import.meta.url);
const currentDir = path.dirname(currentFile);

// Explicitly load root .env and override inherited variables
const envPath = path.resolve(currentDir, '../../../.env');

dotenv.config({
    path: envPath,
    override: true
});

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing from root .env');
}

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL error:', error.message);
});

export async function testDatabaseConnection() {
    const result = await pool.query(`
        SELECT
            NOW() AS current_time,
            current_user,
            current_database()
    `);

    return result.rows[0];
}