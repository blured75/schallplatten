import { Pool, types } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load .env.integration file for integration tests
dotenv.config({ path: path.resolve(__dirname, '../../../.env.integration') });

export const createTestPool = () => {
  // Prevent pg from applying local timezone to DATE columns
  types.setTypeParser(types.builtins.DATE, (val) => new Date(val + 'T00:00:00.000Z'));

  return new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5433'),
    database: 'schallplatten_integration_test', // Avoid erasing production or dev data
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
};

export const cleanupDatabase = async (pool: Pool) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM record_artists');
    await client.query('DELETE FROM records');
    await client.query('DELETE FROM artists');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
