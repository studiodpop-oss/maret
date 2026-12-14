'use client'
import { useState } from 'react'
import Link from 'next/link'
import DuoIcon from '@/components/ui/DuoIcon'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Gagal mengirim link reset')
      } else {
        setMessage(data.message)
      }
    } catch (err: any) {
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
          <h2 style={{ fontSize: 32, fontWeight: 700, color: '#fff', marginBottom: 16, lineHeight: 1.2 }}>Atur Ulang<br />Password</h2>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, fontWeight: 300 }}>
            Keamanan akun kamu adalah prioritas kami. Masukkan email terdaftar untuk mendapatkan link reset.
          </p>
        </div>
      </div>

      {/* RIGHT: Form 50% */}
      <div className="auth-panel-left" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '48px 48px',
        background: '#fff',
      }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#A0927F', textDecoration: 'none' }}>
              <DuoIcon name="ChevronLeft" size={12} /> Beranda
            </Link>
            <Link href="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#A0927F', textDecoration: 'none' }}>
              <DuoIcon name="ChevronLeft" size={12} /> Login
            </Link>
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#1A0F08', marginBottom: 12 }}>
            Lupa Password?
          </h1>
          <p style={{ fontSize: 14, color: '#8A7060', marginBottom: 32 }}>
            Jangan khawatir, kami akan mengirimkan instruksi untuk mengatur ulang password kamu.
          </p>

          {message ? (
            <div style={{ padding: '20px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 12, textAlign: 'center' }}>
              <p style={{ fontSize: 14, color: '#166534', margin: '0 0 16px' }}>{message}</p>
              <Link href="/login" style={{ fontSize: 14, color: '#16A34A', fontWeight: 600, textDecoration: 'none' }}>
                Kembali ke Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6860', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
                  Email Terdaftar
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
                    outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
                  }}
                />
              </div>

              {error && (
                <div style={{ fontSize: 13, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 8, padding: '10px' }}>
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
                  fontFamily: 'inherit', transition: 'background 0.15s'
                }}
              >
                {loading ? 'Mengirim...' : 'Kirim Link Reset'}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
