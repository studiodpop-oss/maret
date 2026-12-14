'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import DuoIcon from '@/components/ui/DuoIcon'

const BENEFITS = [
  { icon: 'Zap', title: 'Daftar dalam 30 detik', desc: 'Isi email dan password — toko langsung aktif tanpa verifikasi panjang.' },
  { icon: 'Shield', title: 'Gratis selamanya', desc: 'Plan Trial tanpa batas waktu. 10 produk pertama, 50 order/bulan, kasir + toko online.' },
  { icon: 'Play', title: 'Langsung bisa pakai', desc: 'Tidak perlu setup teknis. Buka dashboard, tambah produk, langsung transaksi.' },
  { icon: 'Lock', title: 'Data aman & terenkripsi', desc: 'Semua data tersimpan aman. Export kapan saja, tidak pernah dijual ke pihak ketiga.' },
]

const STATS = [
  { num: 'Sisa 24', label: 'Slot Hari Ini' },
  { num: 'Batch #1', label: 'Early Access' },
  { num: 'Gratis', label: 'Pendaftar Pertama' },
]

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleGoogleLogin() {
    setLoading(true)
    // Redirect to local Google Auth route
    window.location.href = '/api/auth/google'
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    
    // Validasi Kompleksitas
    const hasUpper = /[A-Z]/.test(password)
    const hasLower = /[a-z]/.test(password)
    const hasSymbol = /[\W_]/.test(password)
    const hasEmoji = /\p{Extended_Pictographic}/u.test(password)
    
    if (password.length < 8) { setError('Password minimal 8 karakter'); return }
    if (hasEmoji) { setError('Password tidak boleh mengandung emoji'); return }
    if (!hasUpper || !hasLower || !hasSymbol) {
      setError('Password harus mengandung huruf besar, huruf kecil, dan simbol (misal: @, #, !)')
      return
    }
    if (password !== confirm) { setError('Konfirmasi password tidak cocok'); return }
    
    setLoading(true)
    
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mendaftar')
      }
      
      router.push('/onboarding')
      router.refresh()
    } catch (err: any) {
      console.error('[Register] Error:', err)
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        @media (max-width: 768px) {
          .reg-panel-left { display: none !important; }
          .reg-panel-right { padding: 40px 28px !important; }
        }
      `}</style>

      {/* ── LEFT: Benefits 50% ─── */}
      <div className="reg-panel-left" style={{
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
        <div style={{ position: 'absolute', top: -80, right: -80, width: 320, height: 320, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
        <div style={{ position: 'absolute', bottom: -60, left: -60, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.03)' }} />
        <div style={{ position: 'absolute', top: '40%', right: '10%', width: 120, height: 120, borderRadius: '50%', background: 'rgba(196,98,42,0.3)' }} />

        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 440 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.12)', borderRadius: 20, padding: '5px 14px', marginBottom: 20 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ADE80', display: 'inline-block' }} />
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>Platform Gratis untuk UMKM</span>
          </div>

          <h2 style={{ fontSize: 'clamp(24px, 3vw, 38px)', fontWeight: 700, color: '#fff', lineHeight: 1.2, margin: '0 0 14px', letterSpacing: '-0.5px' }}>
            Buat toko kamu<br />
            <em style={{ fontStyle: 'italic', fontWeight: 400, color: 'rgba(255,255,255,0.7)' }}>dalam 30 detik</em>
          </h2>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.55)', lineHeight: 1.7, margin: '0 0 36px', fontWeight: 300 }}>
            Daftar gratis, langsung dapat kasir + toko online. Tidak perlu kartu kredit.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 40 }}>
            {BENEFITS.map(f => (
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

      {/* ── RIGHT: Register form 50% ─── */}
      <div className="reg-panel-right" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '48px 48px',
        background: '#fff',
        position: 'relative',
      }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div style={{ marginBottom: 36 }}>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#A0927F', textDecoration: 'none', marginBottom: 24 }}>
              <DuoIcon name="ChevronLeft" size={12} /> Kembali ke beranda
            </Link>
            <img src="/logo_maret.svg" alt="Maret" style={{ height: 28, width: 'auto', display: 'block', marginBottom: 16 }} />
            <h1 style={{ fontSize: 26, fontWeight: 700, color: '#1A0F08', marginBottom: 6, lineHeight: 1.2 }}>
              Buat Toko Gratis
            </h1>
            <p style={{ fontSize: 14, color: '#8A7060', lineHeight: 1.5, margin: 0 }}>
              Daftar dalam 30 detik, toko langsung aktif
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
                Email
              </label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="kamu@email.com" required
                style={{ width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8', borderRadius: 10, fontSize: 14, background: '#FAFAF7', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color 0.15s' }}
                onFocus={e => e.target.style.borderColor = '#C4622A'}
                onBlur={e => e.target.style.borderColor = '#E8E2D8'} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
                Password
              </label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Min. 8 karakter" required
                style={{ 
                  width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8', 
                  borderRadius: 10, fontSize: 14, background: '#FAFAF7', outline: 'none', 
                  boxSizing: 'border-box', fontFamily: 'inherit', transition: 'all 0.15s',
                  borderColor: password.length >= 8 && /[A-Z]/.test(password) && /[\W_]/.test(password) && !/\p{Extended_Pictographic}/u.test(password) ? '#4ADE80' : (password.length > 0 ? '#FB7185' : '#E8E2D8')
              }} />
            <p style={{ fontSize: 11, color: '#A0927F', marginTop: 6, lineHeight: 1.4 }}>
              INFO: Min. 8 karakter. Wajib huruf besar, huruf kecil dan simbol. Dilarang menggunakan Emoji.
            </p>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
              Konfirmasi Password
            </label>
            <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
              placeholder="Ulangi password" required
              style={{ 
                width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8', 
                borderRadius: 10, fontSize: 14, background: '#FAFAF7', outline: 'none', 
                boxSizing: 'border-box', fontFamily: 'inherit', transition: 'all 0.15s',
                borderColor: confirm === password && confirm.length > 0 ? '#4ADE80' : (confirm.length > 0 ? '#FB7185' : '#E8E2D8')
              }} />
            {confirm.length > 0 && confirm !== password && (
              <p style={{ fontSize: 11, color: '#FB7185', marginTop: 4 }}>Password tidak cocok</p>
            )}
            {confirm.length > 0 && confirm === password && (
              <p style={{ fontSize: 11, color: '#4ADE80', marginTop: 4 }}>Password cocok</p>
            )}
          </div>

            {error && (
              <div style={{ fontSize: 13, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 8, padding: '10px 14px' }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: loading ? '#A0927F' : '#3D1F0D', color: '#fff', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'background 0.15s', marginTop: 4 }}>
              {loading ? 'Membuat akun...' : 'Buat Akun Gratis'}
            </button>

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
              Daftar dengan Google
            </button>
          </form>

          <p style={{ fontSize: 13, color: '#8A7060', marginTop: 20 }}>
            Sudah punya akun?{' '}
            <Link href="/login" style={{ color: '#C4622A', fontWeight: 600, textDecoration: 'none' }}>
              Masuk di sini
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
