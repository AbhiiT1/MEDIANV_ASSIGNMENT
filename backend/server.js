const express = require('express');
const { Client } = require('pg');
const cors = require('cors');
require('dotenv').config();
const { exec } = require('child_process');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

// Configuration for admin connection (postgres generic database)
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: 'postgres' // Connect to default maintenance database
};

// Check DB Existence
app.post('/api/check-db', async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Database name is required' });

    const client = new Client(dbConfig);
    try {
        await client.connect();
        const result = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [name]);
        if (result.rowCount > 0) {
            res.json({ exists: true });
        } else {
            res.json({ exists: false });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    } finally {
        await client.end();
    }
});

// Create New Database
app.post('/api/create-db', async (req, res) => {
    const { name } = req.body;
    // Basic validation
    if (!name || !/^[a-zA-Z0-9_]+$/.test(name)) {
        return res.status(400).json({ error: 'Invalid database name' });
    }

    const client = new Client(dbConfig);
    try {
        await client.connect();
        // Parameterized query for CREATE DATABASE is not supported directly in some drivers, 
        // but sanitization is key. Since we validated the name, we can safeguard injection.
        // However, generic pg query supports text.
        // CREATE DATABASE cannot run inside a transaction block, so we must be careful.
        // But pg driver usually auto-wraps in transaction? No, it doesn't unless we ask.
        await client.query(`CREATE DATABASE "${name}"`);
        res.json({ message: `Database ${name} created successfully` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    } finally {
        await client.end();
    }
});

// Migrate Database
app.post('/api/migrate-db', async (req, res) => {
    const { source, target } = req.body;
    if (!source || !target) return res.status(400).json({ error: 'Source and Target DB names required' });

    // 1. Check if source exists
    // 2. Check if target exists (or create it?)
    // Requirement says: "Transfer ... to the new database". 
    // It implies we dump from source and restore to target.

    // Using pg_dump and psql via child_process
    // Environment variables for password to avoid prompting
    const env = { 
        ...process.env, 
        PGPASSWORD: process.env.DB_PASSWORD,
        PGUSER: process.env.DB_USER,
        PGHOST: process.env.DB_HOST, 
        PGPORT: process.env.DB_PORT 
    };

    // Command: pg_dump source | psql target
    // Note: pipe in Windows might be tricky in some shells, but exec uses default shell.
    const command = `pg_dump "${source}" | psql "${target}"`;

    exec(command, { env }, (error, stdout, stderr) => {
        if (error) {
            console.error(`exec error: ${error}`);
            // Check if it's because pg_dump is missing
            if (error.message.includes('not found') || error.message.includes('is not recognized')) {
                 return res.status(500).json({ error: 'pg_dump or psql command not found in server PATH' });
            }
            return res.status(500).json({ error: `Migration failed: ${stderr || error.message}` });
        }
        res.json({ message: 'Migration completed successfully', output: stdout });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
