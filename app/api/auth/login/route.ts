import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { db } from '@/lib/db'
import { signToken, setAuthCookie } from '@/lib/auth'

const INVALID = 'Email atau password salah'

export async function POST(req: NextRequest) {
  try {
    const { email, password, isAdminPortal } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const { rows } = await db.query('SELECT * FROM public.users WHERE lower(email) = lower($1)', [String(email).trim()])
    const user = rows[0]

    // Same message for unknown email and wrong password (no account enumeration).
    if (!user) return NextResponse.json({ error: INVALID }, { status: 401 })
    if (!user.encrypted_password) {
      return NextResponse.json({ error: 'Akun ini memakai login Google.' }, { status: 400 })
    }
    if (!(await bcrypt.compare(String(password), user.encrypted_password))) {
      return NextResponse.json({ error: INVALID }, { status: 401 })
    }

    if (isAdminPortal) {
      const { rows: adminCheck } = await db.query('SELECT id FROM public.super_admins WHERE user_id = $1', [user.id])
      if (adminCheck.length === 0) {
        return NextResponse.json({ error: 'Access denied. You are not a super admin.' }, { status: 403 })
      }
    }

    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name || undefined,
      avatar_url: user.avatar_url || undefined,
    })

    const response = NextResponse.json({ success: true })
    setAuthCookie(response, token)
    return response
  } catch (error: any) {
    console.error('Login Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
