import { testDatabaseConnection, pool } from './src/config/db.js';

try {
    const result = await testDatabaseConnection();

    console.log('Database connected successfully!');
    console.log(result);
} catch (error) {
    console.error('Database connection failed:', error.message);
} finally {
    await pool.end();
}