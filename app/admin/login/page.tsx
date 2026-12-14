'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import DuoIcon from '@/components/ui/DuoIcon'

const FEATURES = [
  { icon: 'Shield', title: 'Panel Keamanan Tinggi', desc: 'Akses terbatas untuk administrator sistem Maret. Audit trail aktif.' },
  { icon: 'Users', title: 'Manajemen Pengguna', desc: 'Pantau aktivitas seller, ketersediaan slot, dan broadcast info.' },
  { icon: 'Store', title: 'Kontrol Toko', desc: 'Verifikasi domain, manajemen billing, dan bantuan teknis UMKM.' },
  { icon: 'TrendingUp', title: 'Analitik Global', desc: 'Laporan real-time seluruh performa platform di satu tempat.' },
]

const STATS = [
  { num: 'Internal', label: 'Akses Portal' },
  { num: 'Safe', label: 'Terenkripsi' },
  { num: 'Admin', label: 'Level 1' },
]

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, isAdminPortal: true })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      router.push('/admin')
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem.')
    } finally {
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
      <div style={{ display: 'flex', minHeight: '100vh', background: '#fff' }}>
        {/* ── LEFT: Features ─── */}
        <div className="login-panel-right" style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '60px 48px',
          background: 'linear-gradient(145deg, #1A0F08 0%, #3D1F0D 60%, #6B3A1F 100%)',
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', top: -80, right: -80, width: 320, height: 320, borderRadius: '50%', background: 'rgba(255,255,255,0.02)' }} />
          <div style={{ position: 'absolute', bottom: -60, left: -60, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.01)' }} />
          
          <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 440 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: '5px 14px', marginBottom: 20 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#F87171', display: 'inline-block' }} />
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>Super Admin Maret Portal</span>
            </div>

            <h2 style={{ fontSize: '32px', fontWeight: 700, color: '#fff', lineHeight: 1.2, margin: '0 0 14px', letterSpacing: '-0.5px' }}>
              Keamanan Platform adalah<br />
              <em style={{ fontStyle: 'italic', fontWeight: 400, color: 'rgba(255,255,255,0.7)' }}>Prioritas Utama Kami</em>
            </h2>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.5)', lineHeight: 1.7, margin: '0 0 40px', fontWeight: 300 }}>
              Sistem manajemen internal untuk memantau integritas data dan ketersediaan layanan UMKM di seluruh Indonesia.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 40 }}>
              {FEATURES.map(f => (
                <div key={f.title} style={{
                  display: 'flex', gap: 14, alignItems: 'flex-start',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 14, padding: '14px 16px',
                }}>
                  <DuoIcon name={f.icon as any} size={20} color="#fff" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#fff', margin: '0 0 2px' }}>{f.title}</p>
                    <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', margin: 0, lineHeight: 1.5 }}>{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 32, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 24 }}>
              {STATS.map(s => (
                <div key={s.label}>
                  <p style={{ fontSize: 18, fontWeight: 700, color: '#fff', margin: '0 0 2px' }}>{s.num}</p>
                  <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Form ─── */}
        <div className="login-panel-left" style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '48px 48px',
          background: '#fff',
        }}>
          <div style={{ width: '100%', maxWidth: 380 }}>
            <div style={{ marginBottom: 40 }}>
              <img src="/logo_maret.svg" alt="Maret" style={{ height: 28, width: 'auto', display: 'block', marginBottom: 16 }} />
              <h1 style={{ fontSize: 26, fontWeight: 700, color: '#1A0F08', marginBottom: 6 }}>Admin Login</h1>
              <p style={{ fontSize: 14, color: '#8A7060', lineHeight: 1.5 }}>Gunakan kredensial administrator anda untuk melanjutkan.</p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', textTransform: 'uppercase', marginBottom: 6 }}>Email Admin</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="admin@example.com" required
                  style={{ width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8', borderRadius: 10, fontSize: 14, background: '#FAFAF7', outline: 'none' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', textTransform: 'uppercase', marginBottom: 6 }}>Secure Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="********" required
                  style={{ width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8', borderRadius: 10, fontSize: 14, background: '#FAFAF7', outline: 'none' }}
                />
              </div>

              {error && (
                <div style={{ fontSize: 13, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 8, padding: '10px 14px' }}>
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading}
                style={{ width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: loading ? '#A0927F' : '#1A0F08', color: '#fff', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}>
                {loading ? 'Mengautentikasi...' : 'Masuk ke Portal'}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0' }}>
                <div style={{ flex: 1, height: 1, background: '#E8E2D8' }} />
                <span style={{ fontSize: 12, color: '#C5B8AB', fontWeight: 500 }}>Atau</span>
                <div style={{ flex: 1, height: 1, background: '#E8E2D8' }} />
              </div>

              <button type="button" onClick={() => window.location.href = '/api/auth/google?callbackUrl=/admin'} disabled={loading}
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
            </form>

            <p style={{ fontSize: 12, color: '#C5B8AB', marginTop: 32, textAlign: 'center' }}>
              Akses terbatas untuk personil resmi Maret Indonesia.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
