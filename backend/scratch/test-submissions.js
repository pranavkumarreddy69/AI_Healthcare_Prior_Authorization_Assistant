const { Pool } = require('pg');
require('dotenv').config();

const API_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('Starting end-to-end verification tests...');

  // Initialize DB pool
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    // Clean up old test data
    console.log('Cleaning up old test patient records...');
    await pool.query("DELETE FROM status_logs WHERE request_id IN (SELECT id FROM prior_auth_requests WHERE patient_name LIKE 'Test %')");
    await pool.query("DELETE FROM prior_auth_requests WHERE patient_name LIKE 'Test %'");
    console.log('Cleanup completed.');

    // 1. Get initial stats
    console.log('\n--- FETCHING INITIAL STATS ---');
    const initialStatsRes = await fetch(`${API_URL}/dashboard/stats`, {
      headers: { 'Authorization': await getProviderAuthHeader() }
    });
    const initialStats = await initialStatsRes.json();
    console.log('Initial stats:', initialStats);

    // 2. Submit Claim that yields APPROVED
    console.log('\n--- SUBMITTING CLAIM 1 (EXPECTING APPROVED) ---');
    const approvedPayload = {
      patientName: 'Test Approved Patient',
      patientDob: '1980-01-01',
      patientPolicyNumber: 'POL-APPROVED-123',
      diagnosisCode: 'E11.65',
      treatmentCode: '95250',
      clinicalNotes: 'Testing clinical notes for automated approval.',
      supabaseFileUrl: 'https://lrvvtpjnjbfebughhkcp.supabase.co/storage/v1/object/public/medical-documents/records/1782110443633_ynx3x_clinical_records_2.pdf'
    };

    const claim1Res = await fetch(`${API_URL}/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': await getProviderAuthHeader()
      },
      body: JSON.stringify(approvedPayload)
    });
    const claim1Data = await claim1Res.json();
    console.log('Claim 1 response:', {
      id: claim1Data.request?.id,
      status: claim1Data.request?.status,
      message: claim1Data.message
    });

    if (claim1Data.request) {
      // Query DB directly to check status and logs
      const dbClaim1 = await pool.query('SELECT status, ai_summary FROM prior_auth_requests WHERE id = $1', [claim1Data.request.id]);
      console.log('Claim 1 DB Status:', dbClaim1.rows[0]?.status);
      console.log('Claim 1 AI Decision:', dbClaim1.rows[0]?.ai_summary?.recommended_decision);

      const dbLogs1 = await pool.query(`
        SELECT l.status, l.comments, COALESCE(u.first_name || ' ' || u.last_name, 'AI System') AS actor
        FROM status_logs l
        LEFT JOIN users u ON l.updated_by = u.id
        WHERE l.request_id = $1
        ORDER BY l.changed_at ASC
      `, [claim1Data.request.id]);
      console.log('Claim 1 Logs:');
      console.table(dbLogs1.rows);
    }

    // 3. Submit Claim that yields UNDER_REVIEW
    console.log('\n--- SUBMITTING CLAIM 2 (EXPECTING UNDER_REVIEW) ---');
    const underReviewPayload = {
      patientName: 'Test Under Review Patient',
      patientDob: '1985-05-05',
      patientPolicyNumber: 'POL-REVIEW-456',
      diagnosisCode: 'M17.11',
      treatmentCode: '27447',
      clinicalNotes: 'Testing clinical notes for manual review.',
      supabaseFileUrl: 'https://lrvvtpjnjbfebughhkcp.supabase.co/storage/v1/object/public/medical-documents/records/1782110032391_4j7dl_sample_patient_report.pdf'
    };

    const claim2Res = await fetch(`${API_URL}/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': await getProviderAuthHeader()
      },
      body: JSON.stringify(underReviewPayload)
    });
    const claim2Data = await claim2Res.json();
    console.log('Claim 2 response:', {
      id: claim2Data.request?.id,
      status: claim2Data.request?.status,
      message: claim2Data.message
    });

    if (claim2Data.request) {
      // Query DB directly
      const dbClaim2 = await pool.query('SELECT status, ai_summary FROM prior_auth_requests WHERE id = $1', [claim2Data.request.id]);
      console.log('Claim 2 DB Status:', dbClaim2.rows[0]?.status);
      console.log('Claim 2 AI Decision:', dbClaim2.rows[0]?.ai_summary?.recommended_decision);

      const dbLogs2 = await pool.query(`
        SELECT l.status, l.comments, COALESCE(u.first_name || ' ' || u.last_name, 'AI System') AS actor
        FROM status_logs l
        LEFT JOIN users u ON l.updated_by = u.id
        WHERE l.request_id = $1
        ORDER BY l.changed_at ASC
      `, [claim2Data.request.id]);
      console.log('Claim 2 Logs:');
      console.table(dbLogs2.rows);
    }

    // 4. Fetch stats again
    console.log('\n--- FETCHING UPDATED STATS ---');
    const finalStatsRes = await fetch(`${API_URL}/dashboard/stats`, {
      headers: { 'Authorization': await getProviderAuthHeader() }
    });
    const finalStats = await finalStatsRes.json();
    console.log('Final stats:', finalStats);

    // Assert counts incremented correctly
    console.log('\n--- ASSERTIONS ---');
    console.log(`Total claims count difference: ${finalStats.total - initialStats.total} (Expected: 2)`);
    console.log(`Approved count difference: ${finalStats.approved - initialStats.approved} (Expected: 1)`);
    console.log(`Under Review count difference: ${finalStats.underReview - initialStats.underReview} (Expected: 1)`);

  } catch (err) {
    console.error('Test run failed:', err);
  } finally {
    await pool.end();
  }
}

let cachedProviderToken = null;
async function getProviderAuthHeader() {
  if (cachedProviderToken) return `Bearer ${cachedProviderToken}`;

  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'provider@hospital.com',
      password: 'ProviderPass123!'
    })
  });
  const data = await res.json();
  cachedProviderToken = data.token;
  return `Bearer ${cachedProviderToken}`;
}

runTests();
