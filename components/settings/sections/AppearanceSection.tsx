'use client'
import { useState, useEffect } from 'react'
import type { Store } from '@/types'
import { contrastColor, BRAND_PALETTE } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'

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

interface Props { store: Store; toast: ToastFn; onStoreUpdate: (s: Store) => void }

export default function AppearanceSection({ store, toast, onStoreUpdate }: Props) {
  const [color, setColor] = useState(store.primary_color || '#2563EB')
  const [font,  setFont]  = useState(store.font_family   || 'Plus Jakarta Sans')
  const [saving, setSaving] = useState(false)
  const onColor = contrastColor(color)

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

  async function save() {
    setSaving(true)
    try {
      const res = await fetch('/api/stores', {
        method: 'PATCH',
        body: JSON.stringify({ id: store.id, primary_color: color, font_family: font })
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      
      toast('Tampilan tersimpan!')
      onStoreUpdate({ ...store, primary_color: color, font_family: font })
      await fetch('/api/revalidate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subdomain: store.subdomain }) }).catch(() => {})
      setTimeout(() => window.location.reload(), 600)
    } catch (err: any) {
      toast('Gagal menyimpan: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 fade-in">

      {/* Color picker */}
      <div className="card p-6">
        <h3 className="font-display font-bold text-base mb-4">Warna Brand</h3>
        <label className="label mb-3">Pilih dari palette</label>
        <div className="flex gap-2 flex-wrap mb-4">
          {BRAND_PALETTE.map(c => (
            <button key={c} onClick={() => setColor(c)}
              className="w-9 h-9 rounded-lg transition-all hover:scale-110"
              style={{ background: c, outline: color === c ? '3px solid #1A1916' : '3px solid transparent', outlineOffset: 2 }}/>
          ))}
        </div>
        <div className="flex gap-3 items-center">
          <input type="color" value={color} onChange={e => setColor(e.target.value)}
            className="w-11 h-11 rounded-xl p-1 border border-[#E8E6E1] cursor-pointer"/>
          <input className="input" value={color}
            onChange={e => { if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) setColor(e.target.value) }}
            placeholder="#2563EB"/>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: color, borderRadius: 10, padding: '8px 14px', flexShrink: 0 }}>
            <span style={{ color: onColor, fontSize: 13, fontWeight: 800 }}>Aa</span>
            <span style={{ fontSize: 10, color: onColor, opacity: 0.75 }}>{onColor === '#FFFFFF' ? 'teks putih' : 'teks gelap'}</span>
          </div>
        </div>
      </div>

      {/* Font picker */}
      <div className="card p-6">
        <h3 className="font-display font-bold text-base mb-4">Font Toko</h3>
        <div className="grid grid-cols-2 gap-3 mb-4">
          {FONT_OPTIONS.map(f => {
            const active = font === f.key
            return (
              <button key={f.key} onClick={() => setFont(f.key)}
                className="p-4 rounded-2xl text-left transition-all border-2"
                style={{ borderColor: active ? color : '#E8E6E1', background: active ? color + '10' : 'white' }}>
                <p style={{ fontFamily: `'${f.key}', sans-serif`, fontWeight: 700, fontSize: 14, color: active ? color : '#1A1916', marginBottom: 2 }}>{f.label}</p>
                <p style={{ fontFamily: `'${f.key}', sans-serif`, fontSize: 11, color: '#A3A098' }}>{f.sample}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Live preview */}
      <div className="card overflow-hidden">
        <p className="text-[10px] font-bold text-[#A3A098] uppercase tracking-widest px-4 py-3">Preview Toko</p>
        {/* Navbar */}
        <div style={{ background: color, padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: onColor, fontFamily: `'${font}', sans-serif` }}>
              {store.name[0]}
            </div>
            <span style={{ fontWeight: 800, fontSize: 13, color: onColor, fontFamily: `'${font}', sans-serif` }}>{store.name}</span>
          </div>
          <span style={{ background: 'rgba(255,255,255,0.2)', color: onColor, fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 8, fontFamily: `'${font}', sans-serif`, display: 'flex', alignItems: 'center', gap: 4 }}>
            <DuoIcon name="ShoppingCart" size={12} color="currentColor" /> Keranjang
          </span>
        </div>
        {/* Products preview */}
        <div style={{ background: '#F7F6F3', padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          {['Produk A', 'Produk B', 'Produk C'].map((name, i) => (
            <div key={i} style={{ background: 'white', borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }}>
              <div style={{ height: 56, background: color + '14', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DuoIcon name="ShoppingBag" size={24} color={color} />
              </div>
              <div style={{ padding: '8px 10px' }}>
                <p style={{ fontWeight: 700, fontSize: 11, fontFamily: `'${font}', sans-serif`, marginBottom: 2 }}>{name}</p>
                <p style={{ fontWeight: 800, fontSize: 12, color, fontFamily: `'${font}', sans-serif` }}>Rp 50.000</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="btn text-sm font-bold px-6 py-2.5"
        style={{ background: color, color: onColor, opacity: saving ? 0.7 : 1 }}>
        {saving ? 'Menyimpan…' : 'Simpan Tampilan'}
      </button>
    </div>
  )
}
