const { Client } = require('pg');
require('dotenv').config();

const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: 'postgres'
};

const candidateDBName = 'candidate_db';

const setupSQL = `
CREATE TABLE IF NOT EXISTS candidates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    age INTEGER NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(20),
    skills TEXT,
    experience INTEGER,
    applied_position VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Applied' CHECK (status IN ('Applied', 'Interviewing', 'Hired', 'Rejected')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_candidates_modtime ON candidates;
CREATE TRIGGER update_candidates_modtime
BEFORE UPDATE ON candidates
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();
`;

async function setup() {
    const client = new Client(dbConfig);
    try {
        await client.connect();
        console.log('Connected to PostgreSQL server.');

        // 1. Check if database exists
        const res = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [candidateDBName]);
        if (res.rowCount === 0) {
            console.log(`Database '${candidateDBName}' does not exist. Creating...`);
            await client.query(`CREATE DATABASE "${candidateDBName}"`);
            console.log(`Database '${candidateDBName}' created successfully.`);
        } else {
            console.log(`Database '${candidateDBName}' already exists.`);
        }

        await client.end();

        // 2. Connect to the new database and create table
        const newClient = new Client({ ...dbConfig, database: candidateDBName });
        await newClient.connect();
        console.log(`Connected to '${candidateDBName}'. running schema setup...`);

        await newClient.query(setupSQL);
        console.log('Table "candidates" created/verified successfully.');

        await newClient.end();
        console.log('Setup complete.');

    } catch (err) {
        console.error('Error setting up database:', err);
    }
}

setup();
