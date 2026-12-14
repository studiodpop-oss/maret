import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Subdomain routing ({toko}.<APP_DOMAIN>) is only active with NEXT_PUBLIC_STORE_URL_MODE=subdomain
// and wildcard DNS. The default 'path' mode serves stores at /store-preview/<subdomain>.
const APP_DOMAIN = (process.env.NEXT_PUBLIC_APP_DOMAIN || '').toLowerCase()
const SUBDOMAIN_MODE = process.env.NEXT_PUBLIC_STORE_URL_MODE === 'subdomain' && !!APP_DOMAIN

function isValidMaretSubdomain(hostname: string): boolean {
  if (!SUBDOMAIN_MODE) return false
  hostname = hostname.split(':')[0].toLowerCase()
  if (!hostname.endsWith('.' + APP_DOMAIN)) return false

  const sub = hostname.slice(0, -(APP_DOMAIN.length + 1))
  // Tolak subdomain sistem
  const blocked = ['www', 'admin', 'api', 'staging']
  if (blocked.includes(sub)) return false
  
  // Tolak Vercel preview URLs (biasanya mengandung - dan panjang)
  if (sub.includes('-') && sub.length > 20) return false
  
  return /^[a-z0-9-]{2,30}$/.test(sub)
}

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || ''
  const pathname = request.nextUrl.pathname

  if (!isValidMaretSubdomain(hostname)) {
    // Never trust a client-supplied x-store-subdomain header.
    if (request.headers.has('x-store-subdomain')) {
      const headers = new Headers(request.headers)
      headers.delete('x-store-subdomain')
      return NextResponse.next({ request: { headers } })
    }
    return NextResponse.next()
  }

  // 1. Parsing Subdomain
  const subdomain = hostname.split(':')[0].toLowerCase().slice(0, -(APP_DOMAIN.length + 1))

  // 2. Global Skip List (Assets & API)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/static') ||
    pathname.startsWith('/struk/') ||
    pathname.startsWith('/store-preview/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // 3. Platform Routes on Main Domain
  if (!subdomain || subdomain === 'www') {
    const platformPaths = [
      '/', '/login', '/register', '/dashboard', 
      '/onboarding', '/admin', '/terms', '/privacy',
      '/settings', '/pos', '/products', '/orders', 
      '/notifications', '/analytics', '/billing', '/store', '/profile'
    ]
    
    if (platformPaths.some(path => pathname === path || pathname.startsWith(path + '/'))) {
      return NextResponse.next()
    }
  }

  // 4. Super Admin Routing
  if (subdomain === 'admin') {
    // Prevent circular rewrite if already prefixed
    if (pathname.startsWith('/admin')) {
      return NextResponse.next()
    }
    const url = request.nextUrl.clone()
    url.pathname = `/admin${pathname === '/' ? '' : pathname}`
    return NextResponse.rewrite(url)
  }

  // 5. Dashboard / Store Admin Routes on Subdomain
  // Kita deteksi apakah path yang diakses adalah bagian dari dashboard
  const dashboardPaths = [
    '/dashboard', '/pos', '/products', '/orders', 
    '/notifications', '/analytics', '/billing', 
    '/settings', '/store', '/onboarding', '/profile'
  ]

  // Cek apakah pathname diawali /toko atau merupakan path dashboard murni
  const isTokoPrefix = pathname.startsWith('/toko')
  const isDirectDashboardPath = dashboardPaths.some(path => pathname === path || pathname.startsWith(path + '/'))

  if (isTokoPrefix || isDirectDashboardPath) {
    const url = request.nextUrl.clone()
    
    // Jika lewat /toko, kita bersihkan prefixnya
    if (isTokoPrefix) {
      const rest = pathname.replace(/^\/toko/, '') || '/'
      url.pathname = `/dashboard${rest}`
    } else {
      // Jika akses langsung (misal: kopisenja.maret.in/notifications)
      // Kita biarkan pathname apa adanya
      url.pathname = pathname
    }

    // Pass the subdomain to server components as a REQUEST header (read via headers()).
    const headers = new Headers(request.headers)
    headers.set('x-store-subdomain', subdomain)
    return NextResponse.rewrite(url, { request: { headers } })
  }

  // 6. Public Store Routing ({toko}.maret.in/*)
  // Sisanya dianggap sebagai akses ke etalase toko untuk publik
  if (!subdomain) {
    return NextResponse.next()
  }

  const url = request.nextUrl.clone()
  url.pathname = `/store-preview/${subdomain}${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|favicon.svg|logo_maret.svg|.*\\..*).*)' 
  ],
}
