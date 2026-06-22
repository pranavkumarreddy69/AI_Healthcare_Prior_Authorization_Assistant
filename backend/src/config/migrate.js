const fs = require('fs');
const path = require('path');
const { pool } = require('./db');

async function runMigrations() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  console.log(`Reading schema migration file from: ${schemaPath}`);
  
  try {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Running database migrations...');
    await pool.query(schemaSql);
    console.log('Migrations executed successfully.');
  } catch (error) {
    console.error('Error executing database migrations:', error);
    process.exit(1);
  } finally {
    await pool.end();
    console.log('Database pool connection closed.');
  }
}

runMigrations();
