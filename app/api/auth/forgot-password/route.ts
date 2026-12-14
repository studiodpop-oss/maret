import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import crypto from 'crypto'
import { APP_URL } from '@/lib/constants'
import { isEmailConfigured, sendPasswordResetEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()

    // 1. Check if user exists and has a password
    const { rows: users } = await db.query('SELECT id, encrypted_password FROM public.users WHERE email = $1', [email])
    
    if (users.length === 0) {
      // Security: Don't reveal that user doesn't exist
      return NextResponse.json({ message: 'Jika email terdaftar, link reset akan dikirim.' })
    }

    if (!users[0].encrypted_password) {
      return NextResponse.json({ 
        error: 'Akun kamu terdaftar melalui Google/Metode lain tanpa password. Silakan login menggunakan metode tersebut.' 
      }, { status: 400 })
    }

    // 2. Generate token
    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 3600000) // 1 hour

    // 3. Save to database
    await db.query(
      'INSERT INTO public.password_resets (email, token, expires_at) VALUES ($1, $2, $3)',
      [email, token, expiresAt]
    )

    // 4. Deliver the link: by email when RESEND_API_KEY is set, otherwise to the server log
    //    (self-hosted / development setups without an email provider).
    const link = `${APP_URL}/reset-password?token=${token}`
    if (isEmailConfigured()) {
      await sendPasswordResetEmail(email, link).catch(err => console.error('[AUTH] reset email failed:', err))
    } else {
      console.log(`[AUTH] Email not configured. Password reset link for ${email}: ${link}`)
    }

    return NextResponse.json({ message: 'Link reset password telah dikirim ke email kamu.' })
  } catch (error: any) {
    console.error('Forgot password error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan sistem' }, { status: 500 })
  }
}
