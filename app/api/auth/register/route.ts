import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { db } from '@/lib/db'
import { signToken, setAuthCookie } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : null

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Email tidak valid' }, { status: 400 })
    }
    if (password.length < 8) {
      return NextResponse.json({ error: 'Password minimal 8 karakter' }, { status: 400 })
    }

    const { rows: existing } = await db.query('SELECT id FROM public.users WHERE lower(email) = $1', [email])
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const { rows } = await db.query(
      'INSERT INTO public.users (email, encrypted_password, name) VALUES ($1, $2, $3) RETURNING id, email, name',
      [email, hashedPassword, name]
    )
    const user = rows[0]

    const token = await signToken({ userId: user.id, email: user.email, name: user.name || undefined })
    const response = NextResponse.json({ success: true, user })
    setAuthCookie(response, token)
    return response
  } catch (error: any) {
    if (error.code === '23505') return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 400 })
    console.error('Register API error:', error)
    return NextResponse.json({ error: 'Gagal mendaftar' }, { status: 500 })
  }
}
