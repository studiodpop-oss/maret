import { NextRequest, NextResponse } from 'next/server'
import { setAuthCookie } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')
  if (!token) return NextResponse.json({ error: 'Token missing' }, { status: 400 })

  const response = NextResponse.redirect(new URL('/dashboard', req.url))
  setAuthCookie(response, token)
  
  return response
}
