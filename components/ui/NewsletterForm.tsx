'use client'

import React, { useState } from 'react'

export default function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return

    setLoading(true)
    setStatus('loading')

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        body: JSON.stringify({ email })
      })

      if (!res.ok) {
        throw new Error('Gagal bergabung ke waitlist')
      }
      
      setStatus('success')
    } catch (err) {
      console.error('Error joining waitlist:', err)
      setStatus('error')
    } finally {
      setLoading(false)
    }
  }

  if (status === 'success') {
    return (
      <div className="lp-fnews-success" style={{color: '#fff', fontSize: '14px', marginTop: '12px'}}>
        ✨ <strong>Terima kasih!</strong> Anda akan segera kami kabari.
      </div>
    )
  }

  return (
    <form className="lp-fnews-form" onSubmit={handleSubmit}>
      <input 
        type="email" 
        placeholder="Email Anda" 
        className="lp-fnews-input" 
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required 
        disabled={loading}
      />
      <button 
        type="submit" 
        className="lp-fnews-btn" 
        disabled={loading}
      >
        {loading ? '...' : 'Daftar'}
      </button>
      {status === 'error' && (
        <div style={{color: '#ff4d4d', fontSize: '12px', marginTop: '8px'}}>Terjadi kesalahan. Coba lagi?</div>
      )}
    </form>
  )
}
