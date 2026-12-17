import bcrypt from 'bcryptjs';
import { pool } from './src/config/db.js';

const email = 'rabbani9826@gmail.com';
const newPassword = 'Rrr@130821';

async function resetPassword() {
    try {
        const hash = await bcrypt.hash(newPassword, 12);

        const result = await pool.query(
            `UPDATE users
             SET password_hash = $1
             WHERE email = $2
             RETURNING id, email`, [hash, email.toLowerCase()]
        );

        if (result.rowCount === 0) {
            console.log('User not found');
        } else {
            console.log('Password reset successful!');
            console.log(result.rows[0]);
        }
    } catch (error) {
        console.error('Reset failed:', error.message);
    } finally {
        await pool.end();
    }
}

resetPassword();