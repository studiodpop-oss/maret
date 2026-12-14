import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcrypt'

export async function POST(req: NextRequest) {
  try {
    const { token, password } = await req.json()

    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password are required' }, { status: 400 })
    }
    if (typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ error: 'Password minimal 8 karakter' }, { status: 400 })
    }

    // 1. Verify token
    const { rows: resets } = await db.query(
      'SELECT email FROM public.password_resets WHERE token = $1 AND expires_at > NOW() LIMIT 1',
      [token]
    )

    if (resets.length === 0) {
      return NextResponse.json({ error: 'Token tidak valid atau sudah kadaluarsa' }, { status: 400 })
    }

    const email = resets[0].email

    // 2. Hash new password
    const hashedPassword = await bcrypt.hash(password, 10)

    // 3. Update user password
    await db.query('UPDATE public.users SET encrypted_password = $1, updated_at = now() WHERE email = $2', [hashedPassword, email])

    // 4. Delete used token
    await db.query('DELETE FROM public.password_resets WHERE email = $1', [email])

    return NextResponse.json({ message: 'Password berhasil diperbarui' })
  } catch (error: any) {
    console.error('Reset password error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan sistem' }, { status: 500 })
  }
}
