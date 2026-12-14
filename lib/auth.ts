import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

// Checked lazily (not at import time) so `next build` works without secrets.
// There is deliberately NO fallback secret: the app refuses to sign/verify without one.
let cachedSecret: Uint8Array | null = null
function getSecret(): Uint8Array {
  if (cachedSecret) return cachedSecret
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('FATAL: JWT_SECRET is not set or shorter than 32 characters (generate one with `openssl rand -base64 48`).')
  }
  cachedSecret = new TextEncoder().encode(secret)
  return cachedSecret
}

export const COOKIE_NAME = 'maret_auth_token'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export interface AuthPayload {
  userId: string
  email: string
  name?: string
  avatar_url?: string
}

export async function signToken(payload: AuthPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .setIssuedAt()
    .sign(getSecret())
}

export async function verifyToken(token: string): Promise<AuthPayload | null> {
  const secret = getSecret()
  try {
    const { payload } = await jwtVerify(token, secret)
    return payload as unknown as AuthPayload
  } catch {
    return null
  }
}

export function setAuthCookie(res: NextResponse, token: string) {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    // COOKIE_SECURE=false lets you test a production build over plain http (e.g. http://localhost)
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  })
}

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null
  return verifyToken(token)
}

export async function getUser() {
  const session = await getSession()
  if (!session) return null
  return session
}
