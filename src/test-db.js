import pool from './config/database.js';

try {
    const result = await pool.query(`
        SELECT
            current_database() AS database_name,
            COUNT(*) AS total_roles
        FROM roles;
    `);

    console.log('Database connection successful!');
    console.log('Database access successful!');
    console.log(result.rows[0]);

} catch (error) {
    console.error('Database test failed:', error.message);

} finally {
    await pool.end();
}