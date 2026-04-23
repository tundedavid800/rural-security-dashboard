// Run: node src/migrations/seed.js
// Seeds sample data for development
require('dotenv').config({ path: '../../.env' });
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const client = await pool.connect();
  try {
    // Create sample security commander
    const hash = await bcrypt.hash('Commander@2024!', 12);
    await client.query(`
      INSERT INTO users (full_name, email, phone, password_hash, role) VALUES
      ('Col. Abubakar Musa', 'commander@ruralsecu.ng', '+2348034567890', $1, 'security_commander')
      ON CONFLICT (email) DO NOTHING
    `, [hash]);

    // Create sample reporter
    const reporterHash = await bcrypt.hash('Reporter@2024!', 12);
    const communityResult = await client.query(`SELECT id FROM communities WHERE code = 'C001' LIMIT 1`);
    if (communityResult.rows.length > 0) {
      await client.query(`
        INSERT INTO users (full_name, email, phone, password_hash, role, assigned_community_id) VALUES
        ('Malam Ibrahim Reporter', 'reporter.chibok@ruralsecu.ng', '+2348099887766', $1, 'community_reporter', $2)
        ON CONFLICT (email) DO NOTHING
      `, [reporterHash, communityResult.rows[0].id]);
    }

    console.log('✅ Seed data inserted successfully');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(console.error);
