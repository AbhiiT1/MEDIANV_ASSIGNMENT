const { Client } = require('pg');
require('dotenv').config();

const dbName = process.argv[2];

if (!dbName) {
    console.error('Please provide a database name. Usage: node manual_create_db.js <dbname>');
    process.exit(1);
}

const client = new Client({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: 'postgres'
});

async function createDb() {
    try {
        await client.connect();
        console.log(`Connected to Postgres as ${process.env.DB_USER}. Creating database '${dbName}'...`);
        await client.query(`CREATE DATABASE "${dbName}"`);
        console.log(`Database '${dbName}' created successfully.`);
    } catch (err) {
        console.error('Error creating database:', err.message);
    } finally {
        await client.end();
    }
}

createDb();
