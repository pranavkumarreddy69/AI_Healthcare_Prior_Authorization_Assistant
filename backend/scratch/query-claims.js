const { Pool } = require('pg');
require('dotenv').config();

async function queryClaims() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    const res = await pool.query(`
      SELECT id, patient_name, diagnosis_code, treatment_code, status, supabase_file_url, ai_summary->>'recommended_decision' as ai_decision, created_at
      FROM prior_auth_requests
      ORDER BY id DESC
    `);
    
    console.log('--- CLAIMS IN DATABASE ---');
    console.table(res.rows);

    const logsRes = await pool.query(`
      SELECT l.request_id, l.status, l.comments, l.changed_at, u.email as actor_email
      FROM status_logs l
      LEFT JOIN users u ON l.updated_by = u.id
      ORDER BY l.changed_at DESC
      LIMIT 10
    `);
    console.log('\n--- RECENT STATUS LOGS ---');
    console.table(logsRes.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

queryClaims();
