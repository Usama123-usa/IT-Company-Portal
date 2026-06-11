const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

async function initDB() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || ''
    });

    console.log('Connected to MySQL server.');
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'erp_portal'}\`;`);
    console.log(`Database "${process.env.DB_NAME || 'erp_portal'}" created or already exists.`);
    await connection.end();
}

initDB().catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
});
