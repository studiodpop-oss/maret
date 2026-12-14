import { Pool, PoolConfig, types } from 'pg'

// Return timestamps as ISO strings and DATE columns as 'YYYY-MM-DD' instead of JS Date objects.
// Rows are passed straight from Server Components to client components, which treat them as strings.
const TIMESTAMPTZ = 1184
const TIMESTAMP = 1114
const DATE = 1082
types.setTypeParser(TIMESTAMPTZ, (v: string) => {
  // Postgres text format: "2026-12-14 01:53:00.123456+07" (offset may be "+05:30")
  const d = new Date(v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00'))
  return isNaN(d.getTime()) ? v : d.toISOString()
})
types.setTypeParser(TIMESTAMP, (v: string) => v.replace(' ', 'T'))
types.setTypeParser(DATE, (v: string) => v)

/**
 * SSL is OFF by default (local Postgres / docker compose).
 * Turn it on with DATABASE_SSL=true, or put `sslmode=require` in DATABASE_URL
 * (managed Postgres such as Neon, Supabase, RDS).
 * DATABASE_SSL_REJECT_UNAUTHORIZED=false accepts self-signed certificates.
 */
function sslConfig(): PoolConfig['ssl'] {
  const flag = (process.env.DATABASE_SSL || '').toLowerCase()
  const urlWantsSsl = /[?&]sslmode=(require|verify-ca|verify-full|prefer)/i.test(process.env.DATABASE_URL || '')
  if (flag === 'true' || flag === '1' || (flag === '' && urlWantsSsl)) {
    return { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' }
  }
  return false
}

// Reuse one pool across hot reloads in dev.
const globalForPg = globalThis as unknown as { __maretPool?: Pool }

const pool =
  globalForPg.__maretPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: sslConfig(),
    max: Number(process.env.DATABASE_POOL_MAX || 10),
  })

if (process.env.NODE_ENV !== 'production') globalForPg.__maretPool = pool

export const db = {
  query: (text: string, params?: any[]) => pool.query(text, params),
  pool,
}
