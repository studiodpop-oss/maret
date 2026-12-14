import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

/** Change (or, for Google-only accounts, create) the logged-in user's password. */
export async function POST(req: NextRequest) {
  const session = await getUser()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { current, password } = await req.json().catch(() => ({}))
  if (typeof password !== 'string' || password.length < 8) {
    return NextResponse.json({ error: 'Password baru minimal 8 karakter.' }, { status: 400 })
  }

  const { rows } = await db.query('SELECT encrypted_password FROM public.users WHERE id = $1', [session.userId])
  if (!rows[0]) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  if (rows[0].encrypted_password) {
    const ok = typeof current === 'string' && (await bcrypt.compare(current, rows[0].encrypted_password))
    if (!ok) return NextResponse.json({ error: 'Password saat ini salah.' }, { status: 401 })
  }

  const hash = await bcrypt.hash(password, 10)
  await db.query('UPDATE public.users SET encrypted_password = $1, updated_at = now() WHERE id = $2', [hash, session.userId])
  return NextResponse.json({ success: true })
}
