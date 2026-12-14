#!/usr/bin/env node
// Creates (or promotes) a platform super admin.
//
//   DATABASE_URL=postgres://... node scripts/create-admin.mjs admin@example.com 'a-strong-password'
//
// If the email already exists, the account is promoted and its password is left unchanged
// (pass --reset-password to overwrite it). The password is never printed or stored in plain text.
import pg from 'pg'
import bcrypt from 'bcrypt'

const args = process.argv.slice(2)
const reset = args.includes('--reset-password')
const [email, password] = args.filter(a => !a.startsWith('--'))

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: node scripts/create-admin.mjs <email> <password> [--reset-password]')
  process.exit(1)
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const ssl = process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' } : false
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl })
await client.connect()

try {
  const normalized = email.trim().toLowerCase()
  const { rows } = await client.query('SELECT id FROM public.users WHERE lower(email) = $1', [normalized])
  let userId = rows[0]?.id

  if (!userId) {
    if (!password || password.length < 8) {
      console.error('A password of at least 8 characters is required for a new account.')
      process.exit(1)
    }
    const hash = await bcrypt.hash(password, 10)
    const res = await client.query(
      'INSERT INTO public.users (email, encrypted_password, name) VALUES ($1, $2, $3) RETURNING id',
      [normalized, hash, 'Admin']
    )
    userId = res.rows[0].id
    console.log(`Created user ${normalized}`)
  } else if (reset) {
    if (!password || password.length < 8) {
      console.error('A password of at least 8 characters is required with --reset-password.')
      process.exit(1)
    }
    await client.query('UPDATE public.users SET encrypted_password = $1, updated_at = now() WHERE id = $2', [await bcrypt.hash(password, 10), userId])
    console.log(`Password updated for ${normalized}`)
  }

  await client.query('INSERT INTO public.super_admins (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [userId])
  console.log(`${normalized} is now a super admin. Log in at /admin/login`)
} finally {
  await client.end()
}
