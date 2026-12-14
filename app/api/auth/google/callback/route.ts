import { NextRequest, NextResponse } from 'next/server'
import { OAuth2Client } from 'google-auth-library'
import { db } from '@/lib/db'
import { signToken, setAuthCookie } from '@/lib/auth'

const clientId = process.env.GOOGLE_CLIENT_ID
const clientSecret = process.env.GOOGLE_CLIENT_SECRET
const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/google/callback`

const client = new OAuth2Client(clientId, clientSecret, redirectUri)

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')
  
  if (!code) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    return NextResponse.redirect(new URL('/login?error=No code provided', appUrl))
  }

  try {
    const { tokens } = await client.getToken(code)
    client.setCredentials(tokens)
    
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token!,
      audience: clientId,
    })
    
    const payload = ticket.getPayload()
    if (!payload || !payload.email || payload.email_verified === false) {
      throw new Error('Google account email is not verified')
    }

    const email = payload.email
    const name = payload.name || ''
    const avatar_url = payload.picture || ''

    // Check if user exists
    let user;
    const { rows } = await db.query('SELECT * FROM public.users WHERE email = $1', [email])
    
    if (rows.length === 0) {
      // Create user
      const insertRes = await db.query(
        'INSERT INTO public.users (email, name, avatar_url) VALUES ($1, $2, $3) RETURNING *',
        [email, name, avatar_url]
      )
      user = insertRes.rows[0]
    } else {
      user = rows[0]
      // Update avatar/name if changed
      await db.query(
        'UPDATE public.users SET name = $1, avatar_url = $2 WHERE id = $3',
        [name, avatar_url, user.id]
      )
    }

    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      avatar_url: user.avatar_url
    })

    const state = req.nextUrl.searchParams.get('state')
    // Only same-site relative paths (prevents open redirects via `state`).
    const wanted = state ? decodeURIComponent(state) : '/dashboard'
    const callbackUrl = wanted.startsWith('/') && !wanted.startsWith('//') && !wanted.includes('\\') ? wanted : '/dashboard'

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const response = NextResponse.redirect(new URL(callbackUrl, appUrl))
    setAuthCookie(response, token)
    
    return response
  } catch (error: any) {
    console.error('Google Auth Error:', error)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const state = req.nextUrl.searchParams.get('state')
    const loginPath = state && state.includes('admin') ? '/admin/login' : '/login'
    return NextResponse.redirect(new URL(`${loginPath}?error=${encodeURIComponent(error.message)}`, appUrl))
  }
}
