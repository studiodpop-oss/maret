import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard'
  
  const clientId = process.env.GOOGLE_CLIENT_ID
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/google/callback`
  const scope = 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile'

  if (!clientId) {
    // Google login is optional; without GOOGLE_CLIENT_ID send the user back with a readable message.
    return NextResponse.redirect(new URL('/login?error=' + encodeURIComponent('Login Google belum dikonfigurasi di server ini.'), req.url))
  }
  
  const googleUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent&state=${encodeURIComponent(callbackUrl.startsWith('/') && !callbackUrl.startsWith('//') ? callbackUrl : '/dashboard')}`
  
  return NextResponse.redirect(googleUrl)
}
