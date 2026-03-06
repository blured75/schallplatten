import { readFileSync } from 'fs';
import { join } from 'path';
import pool from '../db';

async function runMigrations() {
  const client = await pool.connect();
  
  try {
    console.log('Running database migrations...');
    
    // Read and execute the migration SQL file
    const migrationPath = join(__dirname, '001_create_records_table.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');
    
    await client.query(migrationSQL);
    
    console.log('✅ Migrations completed successfully');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch((error) => {
  console.error('Failed to run migrations:', error);
  process.exit(1);
});
