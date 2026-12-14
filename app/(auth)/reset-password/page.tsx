'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import DuoIcon from '@/components/ui/DuoIcon'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)


  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const t = urlParams.get('token')
    if (t) {
      setToken(t)
    } else {
      setError('Token reset password tidak ditemukan. Silakan minta link baru.')
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!token) { setError('Token tidak valid'); return }
    if (password !== confirm) { setError('Password tidak cocok'); return }
    if (password.length < 8) { setError('Password minimal 8 karakter'); return }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Gagal memperbarui password')
      } else {
        setSuccess(true)
        setTimeout(() => {
          router.push('/login')
          router.refresh()
        }, 3000)
      }
    } catch (err) {
      setError('Terjadi kesalahan koneksi')
    }
    setLoading(false)
  }

  return (
    <>
      <style>{`
        @media (max-width: 768px) {
          .auth-panel-right { display: none !important; }
          .auth-panel-left { padding: 40px 28px !important; }
        }
      `}</style>

      {/* LEFT: Branding/Decor 50% */}
      <div className="auth-panel-right" style={{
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
        
        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 380 }}>
          <img src="/logo_maret.svg" alt="Maret" style={{ height: 40, filter: 'brightness(0) invert(1)', marginBottom: 32 }} />
          <h2 style={{ fontSize: 32, fontWeight: 700, color: '#fff', marginBottom: 16, lineHeight: 1.2 }}>Password<br />Baru</h2>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, fontWeight: 300 }}>
            Silakan buat password baru yang kuat untuk mengamankan akun kamu.
          </p>
        </div>
      </div>

      {/* RIGHT: Form 50% */}
      <div className="auth-panel-left" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'center',
        padding: '60px 48px',
        background: '#fff',
        overflowY: 'auto'
      }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div style={{ display: 'flex', gap: 16, marginBottom: 40 }}>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#A0927F', textDecoration: 'none', fontWeight: 500 }}>
              <DuoIcon name="ChevronLeft" size={12} /> Beranda
            </Link>
            <Link href="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#A0927F', textDecoration: 'none', fontWeight: 500 }}>
              <DuoIcon name="ChevronLeft" size={12} /> Login
            </Link>
          </div>
          <div style={{ marginBottom: 32 }}>
            <h1 style={{ fontSize: 26, fontWeight: 700, color: '#1A0F08', marginBottom: 12 }}>
              Reset Password
            </h1>
            <p style={{ fontSize: 14, color: '#8A7060', margin: 0 }}>
              Masukkan password baru kamu di bawah ini.
            </p>
          </div>

          {success ? (
            <div style={{ padding: '20px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 12, textAlign: 'center' }}>
              <p style={{ fontSize: 16, fontWeight: 600, color: '#166534', margin: '0 0 8px' }}>Berhasil!</p>
              <p style={{ fontSize: 14, color: '#166534', margin: '0 0 16px' }}>Password kamu telah berhasil diperbarui.</p>
              <p style={{ fontSize: 12, color: '#16A34A' }}>Mengalihkan ke halaman login...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
                  Password Baru
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Min. 6 karakter"
                  required
                  style={{
                    width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8',
                    borderRadius: 10, fontSize: 14, background: '#FAFAF7',
                    outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
                    transition: 'all 0.15s',
                    borderColor: password.length >= 6 && /[A-Z]/.test(password) && /[\W_]/.test(password) ? '#4ADE80' : (password.length > 0 ? '#FB7185' : '#E8E2D8')
                  }}
                />
                <p style={{ fontSize: 11, color: '#A0927F', marginTop: 6, lineHeight: 1.4 }}>
                  INFO: Min. 6 karakter. Wajib Huruf Besar dan Simbol. Dilarang menggunakan Emoji.
                </p>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Ulangi password baru"
                  required
                  style={{
                    width: '100%', padding: '11px 14px', border: '1.5px solid #E8E2D8',
                    borderRadius: 10, fontSize: 14, background: '#FAFAF7',
                    outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
                    transition: 'all 0.15s',
                    borderColor: confirm === password && confirm.length > 0 ? '#4ADE80' : (confirm.length > 0 ? '#FB7185' : '#E8E2D8')
                  }}
                />
                {confirm.length > 0 && confirm !== password && (
                  <p style={{ fontSize: 11, color: '#FB7185', marginTop: 4 }}>Password tidak cocok</p>
                )}
                {confirm.length > 0 && confirm === password && (
                  <p style={{ fontSize: 11, color: '#4ADE80', marginTop: 4 }}>Password cocok</p>
                )}
              </div>

              {error && (
                <div style={{ fontSize: 13, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 8, padding: '10px' }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || error.includes('kadaluarsa')}
                style={{
                  width: '100%', padding: '13px', borderRadius: 10, border: 'none',
                  background: (loading || error.includes('kadaluarsa')) ? '#A0927F' : '#3D1F0D', color: '#fff',
                  fontSize: 14, fontWeight: 600, cursor: (loading || error.includes('kadaluarsa')) ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit', transition: 'background 0.15s'
                }}
              >
                {loading ? 'Memperbarui...' : 'Simpan Password Baru'}
              </button>

              {error.includes('kadaluarsa') && (
                <Link href="/forgot-password" style={{ textAlign: 'center', fontSize: 13, color: '#C4622A', textDecoration: 'none', fontWeight: 600 }}>
                  Minta Link Reset Baru
                </Link>
              )}
            </form>
          )}
        </div>
      </div>
    </>
  )
}
