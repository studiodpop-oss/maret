'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import DuoIcon from '@/components/ui/DuoIcon'

const FEATURES = [
  { icon: 'Zap', title: 'Kasir POS Cepat', desc: 'Transaksi offline, hitung kembalian otomatis, print struk thermal 58mm/80mm.' },
  { icon: 'Store', title: 'Toko Online Instan', desc: 'Toko publik di subdomain kamu.maret.in — siap pakai tanpa coding.' },
  { icon: 'Box', title: 'Stok Real-time', desc: 'Stok otomatis berkurang setiap transaksi. Alert saat stok menipis.' },
  { icon: 'TrendingUp', title: 'Laporan & Analytics', desc: 'Revenue harian, produk terlaris, dan tren penjualan dalam satu dashboard.' },
]

const STATS = [
  { num: '92/100', label: 'Slot Terisi' },
  { num: 'Batch #1', label: 'Early Access' },
  { num: 'Aktif', label: 'Dukungan WA' },
]

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Errors passed back by redirects (e.g. Google login not configured).
  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('error')
    if (e) setError(e)
  }, [])

  const handleGoogleLogin = () => {
    window.location.href = '/api/auth/google'
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        throw new Error(data.error || 'Terjadi kesalahan saat login')
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        @media (max-width: 768px) {
          .login-panel-right { display: none !important; }
          .login-panel-left { padding: 40px 28px !important; }
        }
      `}</style>

      {/* ── LEFT: Feature showcase 50% ─── */}
      <div className="login-panel-right" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '60px 48px',
        background: 'linear-gradient(145deg, #3D1F0D 0%, #6B3A1F 60%, #C4622A 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: -80, right: -80, width: 320, height: 320, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
        <div style={{ position: 'absolute', bottom: -60, left: -60, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.03)' }} />
        <div style={{ position: 'absolute', top: '40%', right: '10%', width: 120, height: 120, borderRadius: '50%', background: 'rgba(196,98,42,0.3)' }} />

        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 440 }}>
          {/* Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.12)', borderRadius: 20, padding: '5px 14px', marginBottom: 20 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ADE80', display: 'inline-block' }} />
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>Platform Kasir &amp; Toko Online</span>
          </div>

          <h2 style={{ fontSize: 'clamp(24px, 3vw, 38px)', fontWeight: 700, color: '#fff', lineHeight: 1.2, margin: '0 0 14px', letterSpacing: '-0.5px' }}>
            Semua yang kamu butuhkan,<br />
            <em style={{ fontStyle: 'italic', fontWeight: 400, color: 'rgba(255,255,255,0.7)' }}>dalam satu dashboard</em>
          </h2>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.55)', lineHeight: 1.7, margin: '0 0 40px', fontWeight: 300 }}>
            Dari kasir offline hingga toko online — semua tersinkron otomatis, real-time.
          </p>

          {/* Features */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 40 }}>
            {FEATURES.map(f => (
              <div key={f.title} style={{
                display: 'flex', gap: 14, alignItems: 'flex-start',
                background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 14, padding: '14px 16px',
              }}>
                <DuoIcon name={f.icon as any} size={18} color="#fff" style={{ flexShrink: 0, marginTop: 4 }} />
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#fff', margin: '0 0 2px' }}>{f.title}</p>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', margin: 0, lineHeight: 1.5 }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 32, borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 24 }}>
            {STATS.map(s => (
              <div key={s.label}>
                <p style={{ fontSize: 20, fontWeight: 700, color: '#fff', margin: '0 0 2px', letterSpacing: '-0.5px' }}>{s.num}</p>
                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT: Login form 50% ─── */}
      <div className="login-panel-left" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '48px 48px',
        background: '#fff',
        position: 'relative',
      }}>
        {/* Content wrapper — constrained width for balance */}
        <div style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ marginBottom: 40 }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#A0927F', textDecoration: 'none', marginBottom: 24 }}>
            <DuoIcon name="ChevronLeft" size={12} /> Kembali ke beranda
          </Link>
          <div style={{ display: 'block' }}>
            <img src="/logo_maret.svg" alt="Maret" style={{ height: 28, width: 'auto', display: 'block', marginBottom: 16 }} />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#1A0F08', marginBottom: 6, lineHeight: 1.2 }}>
            Masuk ke Dashboard
          </h1>
          <p style={{ fontSize: 14, color: '#8A7060', lineHeight: 1.5, margin: 0 }}>
            Kelola toko kamu dari satu tempat
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 380 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="kamu@email.com"
              required
              style={{
                width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8',
                borderRadius: 10, fontSize: 14, background: '#FAFAF7',
                outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
                transition: 'border-color 0.15s',
              }}
              onFocus={e => e.target.style.borderColor = '#C4622A'}
              onBlur={e => e.target.style.borderColor = '#E8E2D8'}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Password
              </label>
              <Link href="/forgot-password" style={{ fontSize: 12, color: '#C4622A', textDecoration: 'none', fontWeight: 500 }}>
                Lupa password?
              </Link>
            </div>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="********"
              required
              style={{
                width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8',
                borderRadius: 10, fontSize: 14, background: '#FAFAF7',
                outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
                transition: 'border-color 0.15s',
              }}
              onFocus={e => e.target.style.borderColor = '#C4622A'}
              onBlur={e => e.target.style.borderColor = '#E8E2D8'}
            />
          </div>

          {error && (
            <div style={{ fontSize: 13, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 8, padding: '10px 14px' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '13px', borderRadius: 10, border: 'none',
              background: loading ? '#A0927F' : '#3D1F0D', color: '#fff',
              fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', transition: 'background 0.15s', marginTop: 4,
            }}
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>

          {/* Google OAuth — uncomment when ready for production
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0' }}>
            <div style={{ flex: 1, height: 1, background: '#E8E2D8' }} />
            <span style={{ fontSize: 12, color: '#C5B8AB', fontWeight: 500 }}>Atau</span>
            <div style={{ flex: 1, height: 1, background: '#E8E2D8' }} />
          </div>

          <button type="button" onClick={handleGoogleLogin} disabled={loading}
            style={{ 
              width: '100%', padding: '12px', borderRadius: 10, border: '1.5px solid #E8E2D8', 
              background: '#fff', color: '#3D1F0D', fontSize: 14, fontWeight: 600, 
              cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', 
              justifyContent: 'center', gap: 10, transition: 'all 0.15s' 
            }}
            onMouseOver={e => e.currentTarget.style.background = '#FAFAF8'}
            onMouseOut={e => e.currentTarget.style.background = '#fff'}
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: 18, height: 18 }} />
            Masuk dengan Google
          </button>
          */}
        </form>

        <p style={{ fontSize: 13, color: '#8A7060', marginTop: 24, maxWidth: 380 }}>
          Belum punya akun?{' '}
          <Link href="/register" style={{ color: '#C4622A', fontWeight: 600, textDecoration: 'none' }}>
            Daftar gratis
          </Link>
        </p>

        </div>

        <p style={{ position: 'absolute', bottom: 24, fontSize: 11, color: '#C5B8AB', margin: 0 }}>
          © 2026 Maret | Platform UMKM Indonesia
        </p>
      </div>
    </>
  )
}
