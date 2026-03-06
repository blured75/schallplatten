import { Pool } from 'pg';
import dotenv from 'dotenv';
import * as path from 'path';
import { types } from 'pg';

const envFile = process.env.NODE_ENV === 'integration' ? '.env.integration' : '.env';
dotenv.config({ path: path.resolve(__dirname, '../', envFile) });

// Prevent pg from applying local timezone to DATE columns
types.setTypeParser(types.builtins.DATE, (val) => new Date(val + 'T00:00:00.000Z'));

const pool = new Pool({
    user: process.env.DB_USER,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: parseInt(process.env.DB_PORT || '5432'),
    host: process.env.DB_HOST,
});

export default pool;
