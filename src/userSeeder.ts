import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { pool } from './config/db';

// Define the seed users (adjust credentials as needed)
const seedUsers = [
  {
    name: 'Ken Mutua',
    email: 'kenmutua103@gmail.com',
    password: 'Admin123!',
    role: 'admin',
  }
];

async function runSeeder() {
  try {
    console.log('🌱 Starting user seeder...');

    for (const user of seedUsers) {
      // Check if user already exists
      const existing = await pool.query('SELECT id FROM users WHERE email = $1', [user.email]);
      if (existing.rows.length > 0) {
        console.log(`⏭️  Skipping ${user.email} – already exists.`);
        continue;
      }

      // Hash password
      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash(user.password, salt);

      // Insert user
      const result = await pool.query(
        `INSERT INTO users (name, email, password, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, role`,
        [user.name, user.email, hashedPassword, user.role]
      );

      console.log(`✅ Inserted: ${user.email} (${user.role}) – ID: ${result.rows[0].id}`);
    }

    console.log('🎉 User seeding completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeder failed:', error);
    process.exit(1);
  }
}

runSeeder();