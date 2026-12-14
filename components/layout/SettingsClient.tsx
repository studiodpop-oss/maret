'use client'
import { SUBDOMAIN_SUFFIX } from '@/lib/constants'
import { useState, useRef, useEffect } from 'react'
import type { Store } from '@/types'
import { BRAND_PALETTE, contrastColor } from '@/lib/utils'

const FONT_OPTIONS = [
  { key: 'Plus Jakarta Sans', label: 'Jakarta Sans', sample: 'Modern & elegan' },
  { key: 'Poppins',           label: 'Poppins',      sample: 'Populer & bersih' },
  { key: 'Nunito',            label: 'Nunito',       sample: 'Ramah & bulat' },
  { key: 'Inter',             label: 'Inter',        sample: 'Minimalis & tegas' },
]

const FONT_URLS: Record<string, string> = {
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;600;700;800',
  'Poppins': 'Poppins:wght@400;600;700;800',
  'Nunito': 'Nunito:wght@400;600;700;800',
  'Inter': 'Inter:wght@400;600;700;800',
}

function Ic({ d, size = 16 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>
}

export default function SettingsClientPage({ store: initialStore }: { store: Store }) {
  const [form, setForm] = useState({ ...initialStore, font_family: initialStore.font_family || 'Plus Jakarta Sans' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const up = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const color   = form.primary_color || '#2563EB'
  const onColor = contrastColor(color)
  const font    = form.font_family || 'Plus Jakarta Sans'

  // Load all font options so the picker renders correctly
  useEffect(() => {
    Object.entries(FONT_URLS).forEach(([name, url]) => {
      const id = `gf-settings-${name.replace(/\s+/g, '')}`
      if (document.getElementById(id)) return
      const link = Object.assign(document.createElement('link'), {
        id, rel: 'stylesheet',
        href: `https://fonts.googleapis.com/css2?family=${url}&display=swap`,
      })
      document.head.appendChild(link)
    })
  }, [])

  async function uploadLogo(file: File) {
    if (!file) return
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('path', `logos/${form.id}`)

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
    const data = await res.json()
    
    if (res.ok) {
      const url = data.url + '?t=' + Date.now()
      await fetch('/api/stores', {
        method: 'PATCH',
        body: JSON.stringify({ id: form.id, logo_url: url })
      })
      setForm(f => ({ ...f, logo_url: url }))
    }
    setUploading(false)
  }

  async function removeLogo() {
    await fetch('/api/stores', {
      method: 'PATCH',
      body: JSON.stringify({ id: form.id, logo_url: null })
    })
    setForm(f => ({ ...f, logo_url: null }))
  }

  async function save() {
    setSaving(true)
    setSaveError('')
    const res = await fetch('/api/stores', {
      method: 'PATCH',
      body: JSON.stringify({
        id: form.id,
        name: form.name,
        subdomain: form.subdomain,
        description: form.description ?? null,
        primary_color: form.primary_color,
        font_family: font,
      })
    })
    
    setSaving(false)
    if (!res.ok) {
      const data = await res.json()
      setSaveError('Gagal menyimpan: ' + (data.error || 'Terjadi kesalahan'))
    } else {
      setSaved(true)
      // Revalidate public store page cache
      await fetch('/api/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subdomain: form.subdomain }),
      }).catch(() => {})
      // Force full page reload so all server components get fresh data
      setTimeout(() => window.location.reload(), 600)
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-2xl fade-in">
      <div className="mb-7">
        <h1 className="text-2xl font-display font-bold mb-1">Pengaturan Toko</h1>
        <p className="text-sm text-[#6B6860]">Kelola informasi dan tampilan toko kamu</p>
      </div>

      {/* Logo */}
      <div className="card p-6 mb-4">
        <h3 className="font-bold text-sm mb-4">Logo Toko</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 72, height: 72, borderRadius: 18, background: form.logo_url ? 'transparent' : color, border: form.logo_url ? '2px solid #E8E6E1' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
            {form.logo_url
              ? <img src={form.logo_url} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
              : <span style={{ fontSize: 28, fontWeight: 800, color: onColor, fontFamily: `'${font}', sans-serif` }}>{form.name[0]}</span>
            }
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
              onChange={e => { if (e.target.files?.[0]) uploadLogo(e.target.files[0]) }}/>
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              style={{ padding: '8px 18px', borderRadius: 10, border: `1.5px solid ${color}`, background: 'white', color, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6, opacity: uploading ? 0.6 : 1 }}>
              <Ic d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" size={14}/>
              {uploading ? 'Mengupload...' : 'Upload Logo'}
            </button>
            {form.logo_url && (
              <button onClick={removeLogo}
                style={{ padding: '8px 18px', borderRadius: 10, border: '1.5px solid #FECDD3', background: '#FFF1F2', color: '#BE123C', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                Hapus Logo
              </button>
            )}
            <p style={{ fontSize: 11, color: '#A3A098' }}>JPG, PNG, WebP · Maks. 2MB</p>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="card p-6 mb-4">
        <h3 className="font-bold text-sm mb-4">Informasi Toko</h3>
        <div className="space-y-4">
          <div><label className="label">Nama Toko</label>
            <input className="input" value={form.name} onChange={e => up('name', e.target.value)}/></div>
          <div><label className="label">Deskripsi</label>
            <textarea className="input resize-none" rows={3} value={form.description || ''} onChange={e => up('description', e.target.value)} placeholder="Ceritakan tokomu..."/></div>
          <div><label className="label">Subdomain</label>
            <div className="flex">
              <input className="input rounded-r-none border-r-0" value={form.subdomain}
                onChange={e => up('subdomain', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}/>
              <span className="flex items-center px-4 bg-[#F5F4F1] border border-[#E8E6E1] rounded-r-xl text-sm text-[#6B6860] whitespace-nowrap">{SUBDOMAIN_SUFFIX}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Brand */}
      <div className="card p-6 mb-4">
        <h3 className="font-bold text-sm mb-4">Warna & Font</h3>

        {/* Color palette */}
        <label className="label mb-3">Warna Utama</label>
        <div className="flex gap-2.5 flex-wrap mb-4">
          {BRAND_PALETTE.map(c => (
            <button key={c} onClick={() => up('primary_color', c)}
              className="w-9 h-9 rounded-lg transition-all duration-150 hover:scale-110"
              style={{ background: c, outline: form.primary_color === c ? `3px solid #1A1916` : '3px solid transparent', outlineOffset: 2 }}/>
          ))}
        </div>
        <div className="flex gap-3 items-center mb-6">
          <input type="color" value={form.primary_color} onChange={e => up('primary_color', e.target.value)}
            className="w-11 h-11 rounded-xl p-1 border border-[#E8E6E1] cursor-pointer"/>
          <input className="input" value={form.primary_color} onChange={e => {
            const v = e.target.value
            if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) up('primary_color', v)
          }} placeholder="#2563EB"/>
          {/* Contrast indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: color, borderRadius: 10, padding: '6px 12px', flexShrink: 0 }}>
            <span style={{ color: onColor, fontSize: 12, fontWeight: 700 }}>Aa</span>
            <span style={{ fontSize: 10, color: onColor, opacity: 0.7 }}>{onColor === '#FFFFFF' ? 'teks putih' : 'teks gelap'}</span>
          </div>
        </div>

        {/* Font picker */}
        <label className="label mb-3">Font Toko</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
          {FONT_OPTIONS.map(f => {
            const active = font === f.key
            return (
              <button key={f.key} onClick={() => up('font_family', f.key)}
                style={{ padding: '12px 14px', borderRadius: 14, border: `2px solid ${active ? color : '#E8E6E1'}`, background: active ? color + '10' : 'white', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s' }}>
                <p style={{ fontFamily: `'${f.key}', sans-serif`, fontWeight: 700, fontSize: 14, color: active ? color : '#1A1916', marginBottom: 2 }}>{f.label}</p>
                <p style={{ fontFamily: `'${f.key}', sans-serif`, fontSize: 11, color: '#A3A098' }}>{f.sample}</p>
              </button>
            )
          })}
        </div>

        {/* Preview — matches the actual store layout */}
        <div style={{ border: '1.5px solid #E8E6E1', borderRadius: 16, overflow: 'hidden' }}>
          <p style={{ fontSize: 10, fontWeight: 700, color: '#A3A098', textTransform: 'uppercase', letterSpacing: 1, padding: '10px 14px 8px' }}>Preview Toko</p>

          {/* Simulated navbar (white bg — matches real store) */}
          <div style={{ background: 'white', borderTop: '1px solid #F0EEE9', borderBottom: '1px solid #F0EEE9', padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: color, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {form.logo_url
                  ? <img src={form.logo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
                  : <span style={{ color: onColor, fontWeight: 800, fontSize: 12, fontFamily: `'${font}', sans-serif` }}>{form.name[0]}</span>
                }
              </div>
              <span style={{ fontWeight: 800, fontSize: 13, color: '#1A1916', fontFamily: `'${font}', sans-serif` }}>{form.name}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#6B6860', fontFamily: `'${font}', sans-serif` }}>Beranda</span>
              <span style={{ fontSize: 11, color: '#6B6860', fontFamily: `'${font}', sans-serif` }}>Katalog</span>
              <span style={{ background: color, color: onColor, fontSize: 10, fontWeight: 800, padding: '4px 10px', borderRadius: 8, fontFamily: `'${font}', sans-serif` }}>
                🛒 Keranjang
              </span>
            </div>
          </div>

          {/* Simulated hero (matches real store hero) */}
          <div style={{ background: color, padding: '20px 14px', textAlign: 'center' }}>
            {form.logo_url && (
              <div style={{ width: 36, height: 36, borderRadius: 10, overflow: 'hidden', margin: '0 auto 8px', border: `2px solid ${onColor === '#FFFFFF' ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.1)'}` }}>
                <img src={form.logo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
              </div>
            )}
            <p style={{ fontWeight: 900, fontSize: 15, color: onColor, fontFamily: `'${font}', sans-serif`, marginBottom: 4 }}>{form.name}</p>
            {form.description && <p style={{ fontSize: 10, color: onColor, opacity: 0.75, fontFamily: `'${font}', sans-serif`, marginBottom: 10 }}>{form.description}</p>}
            <span style={{ background: 'white', color: '#1A1916', fontSize: 10, fontWeight: 800, padding: '5px 14px', borderRadius: 8, fontFamily: `'${font}', sans-serif`, boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
              Lihat Katalog →
            </span>
          </div>
        </div>
      </div>

      {/* Payment methods */}
      <div className="card p-6 mb-6">
        <h3 className="font-bold text-sm mb-1">Metode Pembayaran</h3>
        <p className="text-xs text-[#A3A098] mb-4">Aktif: Cash (POS) + Transfer Manual (Online)</p>
        {[
          { name: 'QRIS', desc: 'Bayar via QR code' },
          { name: 'Midtrans', desc: 'Payment gateway lengkap' },
        ].map((p, i) => (
          <div key={i} className="flex justify-between items-center p-3 bg-[#F5F4F1] rounded-xl mb-2 last:mb-0">
            <div>
              <p className="font-semibold text-sm">{p.name}</p>
              <p className="text-xs text-[#A3A098]">{p.desc}</p>
            </div>
            <span className="badge badge-warning">Segera</span>
          </div>
        ))}
      </div>

      {saveError && (
        <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: 12, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#BE123C' }}>
          {saveError}
        </div>
      )}

      <button onClick={save} disabled={saving}
        style={{ padding: '12px 28px', borderRadius: 14, background: color, color: onColor, border: 'none', fontSize: 14, fontWeight: 800, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 8 }}>
        {saving ? 'Menyimpan...' : saved ? '✓ Tersimpan! Memuat ulang...' : 'Simpan Perubahan'}
      </button>
    </div>
  )
}
