'use client'
import { useState, useRef, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { Product, Store, Category } from '@/types'
import ProductSettingsSection from '@/components/settings/sections/ProductSettingsSection'
import { fmt } from '@/lib/utils'
import { toast } from '@/components/ui/Toast'
import DuoIcon from '@/components/ui/DuoIcon'

// DuoIcon is used for all iconography to maintain a professional, cohesive design language.

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return createPortal(children, document.body)
}

// ─── Margin helper ────────────────────────────────────────────────────────────
function margin(price: number, cost: number) {
  if (!cost || cost <= 0) return null
  return Math.round(((price - cost) / price) * 100)
}

// ─── Robust Image Component ──────────────────────────────────────────────────
function ProductImage({ src, alt, className, style, isDigital, color, size = 40 }: {
  src?: string | null; alt?: string; className?: string; style?: React.CSSProperties
  isDigital?: boolean; color?: string; size?: number
}) {
  const [error, setError] = useState(false)
  
  if (!src || error) {
    return (
      <div className={className} style={{ 
        width: size, height: size, borderRadius: style?.borderRadius || 12, 
        background: isDigital ? '#F3E8FF' : `${color}15`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', 
        flexShrink: 0, ...style 
      }}>
        <DuoIcon name={isDigital ? 'FileText' : 'Package'} size={size * 0.5} color={isDigital ? '#7C3AED' : color} />
      </div>
    )
  }

  // Direct URL with no-referrer usually handles Unsplash well
  const imageUrl = src

  return (
    <img 
      src={imageUrl} 
      alt={alt} 
      className={className} 
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
      style={{ 
        width: size, height: size, borderRadius: style?.borderRadius || 12, 
        objectFit: 'cover', flexShrink: 0, ...style 
      }} 
    />
  )
}

// ─── Image Input ──────────────────────────────────────────────────────────────
function ImageInput({ value, onChange, compact = false, storeId, productId }: {
  value: string; onChange: (url: string) => void; compact?: boolean; storeId: string; productId?: string
}) {
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    if (!file.type.startsWith('image/')) { toast.error('File harus berupa gambar'); return }
    if (file.size > 2 * 1024 * 1024) { toast.error('Maksimal 2MB'); return }
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', 'products')
    formData.append('storeId', storeId)

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload gagal')
      onChange(data.url)
    } catch (err: any) {
      toast.error('Gagal upload: ' + err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <div onClick={() => !uploading && fileRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
        style={{ border: '2px dashed #D1CEC7', borderRadius: 12, padding: compact ? '10px 16px' : '20px 16px', textAlign: 'center', cursor: uploading ? 'wait' : 'pointer', background: '#FAFAF9', transition: 'all 0.15s' }}>
        {uploading ? (
          <div className="flex flex-col items-center justify-center gap-2">
            <DuoIcon name="Loader2" size={24} color="#6B6860" className="animate-spin" />
            <p style={{ fontSize: 13, color: '#6B6860' }}>Mengupload...</p>
          </div>
        ) : (
          <>
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center mx-auto mb-2 shadow-sm">
              <DuoIcon name="Camera" size={compact ? 16 : 20} color="#6B6860" />
            </div>
            <p style={{ fontSize: 13, fontWeight: 600, color: '#1A1916', marginBottom: 2 }}>{value ? 'Ganti Gambar' : 'Upload Gambar'}</p>
            {!compact && <p style={{ fontSize: 11, color: '#A3A098' }}>JPG, PNG, WebP · Maks. 2MB</p>}
          </>
        )}
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
      </div>
      {value && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, padding: 8, background: '#F5F4F1', borderRadius: 12, border: '1.5px solid #E8E6E1' }}>
          <ProductImage src={value} alt="preview" size={compact ? 36 : 48} style={{ borderRadius: 8 }} />
          <p style={{ fontSize: 11, color: '#6B6860', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</p>
          <button type="button" onClick={() => onChange('')} style={{ fontSize: 11, color: '#DC2626', background: '#FEF2F2', padding: '4px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, flexShrink: 0 }}>Hapus</button>
        </div>
      )}
    </div>
  )
}

// ─── Quick Add Row ────────────────────────────────────────────────────────────
interface QuickRow { name: string; price: string; cost_price: string; stock: string; category: string; image_url: string; is_digital: boolean }
const EMPTY: QuickRow = { name: '', price: '', cost_price: '', stock: '', category: '', image_url: '', is_digital: false }

function QuickAddRow({ color, storeId, categories, onSave, onCancel, isLimitReached }: {
  color: string; storeId: string; categories: string[]
  onSave: (p: Product) => void; onCancel: () => void; isLimitReached: boolean
}) {
  const [row, setRow] = useState<QuickRow>(EMPTY)
  const [saving, setSaving] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => { nameRef.current?.focus() }, [])

  const up = (k: keyof QuickRow, v: string) => { setRow(r => ({ ...r, [k]: v })) }

  async function save() {
    if (isLimitReached) { toast.error('Limit Tercapai', 'Anda telah mencapai batas produk untuk paket ini.'); return }
    if (!row.name.trim()) { toast.error('Validasi Gagal', 'Nama wajib diisi'); nameRef.current?.focus(); return }
    const price = parseInt(row.price)
    if (!row.price || isNaN(price) || price < 0) { toast.error('Validasi Gagal', 'Harga tidak valid'); return }
    setSaving(true)
    const res = await fetch('/api/products', {
      method: 'POST',
      body: JSON.stringify({
        store_id: storeId, name: row.name.trim(), price,
        cost_price: parseInt(row.cost_price) || 0,
        stock: row.is_digital ? 0 : (parseInt(row.stock) || 0),
        category: row.category.trim() || null,
        image_url: row.image_url.trim() || null,
        is_active: true, is_digital: row.is_digital, description: null,
      })
    })
    const data = await res.json()
    if (!res.ok) { toast.error('Gagal', data.error || 'Gagal menyimpan'); setSaving(false); return }
    onSave(data)
    setSaving(false)
    setRow(EMPTY)
    nameRef.current?.focus()
  }

  const ORDER: (keyof QuickRow)[] = ['name', 'price', 'cost_price', 'stock', 'category', 'image_url']

  function handleKeyDown(e: React.KeyboardEvent, field: keyof QuickRow) {
    if (e.key === 'Escape') { onCancel(); return }
    if (e.key === 'Enter') {
      e.preventDefault()
      const idx = ORDER.indexOf(field)
      if (idx < ORDER.length - 1) document.getElementById(`quick-${ORDER[idx + 1]}`)?.focus()
      else save()
    }
    if (e.key === 'Tab' && field === 'image_url' && !e.shiftKey) { e.preventDefault(); save() }
  }

  const inp: React.CSSProperties = {
    width: '100%', height: 34, padding: '0 10px',
    border: `1.5px solid ${color}40`, borderRadius: 8,
    fontSize: 13, fontFamily: 'inherit', background: 'white',
    outline: 'none', color: 'inherit', transition: 'border-color 0.12s',
  }
  const onFocus = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = color }
  const onBlur  = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = `${color}40` }

  return (
    <>
      <tr style={{ background: `${color}06` }}>
        <td className="table-td" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', background: '#F0F0EE', borderRadius: 8, padding: 2, gap: 2 }}>
              <button type="button" onClick={() => setRow(r => ({ ...r, is_digital: false }))}
                style={{ flex: 1, padding: '4px 0', fontSize: 11, fontWeight: 700, borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.12s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                  background: !row.is_digital ? '#1A1916' : 'transparent', color: !row.is_digital ? '#fff' : '#6B6860' }}>
                <DuoIcon name="Package" size={12} color={!row.is_digital ? '#fff' : '#6B6860'} /> Fisik
              </button>
              <button type="button" onClick={() => setRow(r => ({ ...r, is_digital: true }))}
                style={{ flex: 1, padding: '4px 0', fontSize: 11, fontWeight: 700, borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.12s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                  background: row.is_digital ? '#7C3AED' : 'transparent', color: row.is_digital ? '#fff' : '#6B6860' }}>
                <DuoIcon name="FileText" size={12} color={row.is_digital ? '#fff' : '#6B6860'} /> Digital
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: 7, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <DuoIcon name="Plus" size={14} color={color} />
              </div>
              <input ref={nameRef} id="quick-name" style={{ ...inp, minWidth: 150 }}
                value={row.name} onChange={e => up('name', e.target.value)}
                onKeyDown={e => handleKeyDown(e, 'name')} onFocus={onFocus} onBlur={onBlur}
                placeholder="Nama produk..." />
            </div>
          </div>
        </td>
        <td className="table-td" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <input id="quick-category" list="cat-list" style={{ ...inp, maxWidth: 110 }}
            value={row.category} onChange={e => up('category', e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'category')} onFocus={onFocus} onBlur={onBlur}
            placeholder="Kategori" />
          <datalist id="cat-list">{categories.map(c => <option key={c} value={c} />)}</datalist>
        </td>
        <td className="table-td" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#6B6860', padding: '0 5px 0 8px', height: 34, display: 'flex', alignItems: 'center', background: '#F5F4F1', border: '1.5px solid #E8E6E1', borderRight: 'none', borderRadius: '8px 0 0 8px', flexShrink: 0 }}>Rp</span>
              <input id="quick-price" type="number" style={{ ...inp, borderRadius: '0 8px 8px 0', maxWidth: 90 }}
                value={row.price} onChange={e => up('price', e.target.value)}
                onKeyDown={e => handleKeyDown(e, 'price')} onFocus={onFocus} onBlur={onBlur}
                placeholder="Jual" min="0" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#6B6860', padding: '0 5px 0 8px', height: 34, display: 'flex', alignItems: 'center', background: '#F5F4F1', border: '1.5px solid #E8E6E1', borderRight: 'none', borderRadius: '8px 0 0 8px', flexShrink: 0 }}>Rp</span>
              <input id="quick-cost_price" type="number" style={{ ...inp, borderRadius: '0 8px 8px 0', maxWidth: 90 }}
                value={row.cost_price} onChange={e => up('cost_price', e.target.value)}
                onKeyDown={e => handleKeyDown(e, 'cost_price')} onFocus={onFocus} onBlur={onBlur}
                placeholder="Modal" min="0" />
            </div>
          </div>
        </td>
        <td className="table-td" style={{ paddingTop: 10, paddingBottom: 10 }}>
          {row.is_digital
            ? <div><span style={{ fontWeight: 800, color: '#7C3AED', fontSize: 20, lineHeight: 1 }}>∞</span><p style={{ fontSize: 9, color: '#7C3AED', fontWeight: 700 }}>Tak Terbatas</p></div>
            : <input id="quick-stock" type="number" style={{ ...inp, maxWidth: 70 }}
                value={row.stock} onChange={e => up('stock', e.target.value)}
                onKeyDown={e => handleKeyDown(e, 'stock')} onFocus={onFocus} onBlur={onBlur}
                placeholder="0" min="0" />}
        </td>
        <td className="table-td" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <div style={{ minWidth: 200 }}>
            <ImageInput value={row.image_url} onChange={v => up('image_url', v)} compact storeId={storeId} />
          </div>
        </td>
        <td className="table-td" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <span className="badge badge-success" style={{ fontSize: 10 }}>Aktif</span>
        </td>
        <td className="table-td" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={save} disabled={saving || isLimitReached} style={{ height: 32, padding: '0 12px', borderRadius: 8, background: (saving || isLimitReached) ? '#D1CEC7' : color, color: '#fff', border: 'none', fontSize: 12, fontWeight: 700, cursor: (saving || isLimitReached) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
              {saving ? 'Simpan...' : isLimitReached ? 'Limit !' : <><DuoIcon name="Check" size={12} color="#fff" /> Simpan</>}
            </button>
            <button onClick={onCancel} style={{ height: 32, padding: '0 10px', borderRadius: 8, background: 'transparent', color: '#6B6860', border: '1.5px solid #E8E6E1', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DuoIcon name="X" size={13} color="#6B6860" />
            </button>
          </div>
        </td>
      </tr>
    </>
  )
}

// ─── Import Modal ─────────────────────────────────────────────────────────────
interface ImportRow { name: string; price: number; stock: number; category: string; description: string; image_url: string; _ok: boolean; _err: string }

const COL_ALIASES: Record<string, keyof Omit<ImportRow, '_ok' | '_err'>> = {
  nama: 'name', name: 'name', produk: 'name', 'nama produk': 'name',
  harga: 'price', price: 'price', 'harga (rp)': 'price', 'harga(rp)': 'price',
  stok: 'stock', stock: 'stock', qty: 'stock',
  kategori: 'category', category: 'category',
  deskripsi: 'description', description: 'description',
  gambar: 'image_url', image: 'image_url', 'gambar url': 'image_url', image_url: 'image_url',
}

function parseRows(raw: Record<string, string>[]): ImportRow[] {
  return raw.map(r => {
    const mapped: Partial<ImportRow> = {}
    for (const [k, v] of Object.entries(r)) {
      const field = COL_ALIASES[k.toLowerCase().trim()]
      if (field) (mapped as Record<string, unknown>)[field] = v
    }
    const name = (mapped.name || '').toString().trim()
    const price = parseInt((mapped.price || '0').toString().replace(/[^0-9]/g, '')) || 0
    const stock = parseInt((mapped.stock || '0').toString().replace(/[^0-9]/g, '')) || 0
    const category = (mapped.category || '').toString().trim()
    const description = (mapped.description || '').toString().trim()
    const image_url = (mapped.image_url || '').toString().trim()
    const _ok = !!name && price >= 0
    const _err = !name ? 'Nama kosong' : price < 0 ? 'Harga negatif' : ''
    return { name, price, stock, category, description, image_url, _ok, _err }
  }).filter(r => r.name)
}

function ImportModal({ color, storeId, remainingQuota, onImported, onClose }: {
  color: string; storeId: string; remainingQuota: number
  onImported: (products: Product[]) => void; onClose: () => void
}) {
  const [rows, setRows] = useState<ImportRow[]>([])
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [fileName, setFileName] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  async function processFile(file: File) {
    setFileName(file.name); setRows([])
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext === 'csv') {
      const text = await file.text()
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
      if (lines.length < 2) return
      const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim())
      const raw = lines.slice(1).map(line => {
        const vals = line.split(',').map(v => v.replace(/^"|"$/g, '').trim())
        const obj: Record<string, string> = {}
        headers.forEach((h, i) => { obj[h] = vals[i] || '' })
        return obj
      })
      setRows(parseRows(raw))
    } else if (ext === 'xlsx' || ext === 'xls') {
      const { read, utils } = await import('xlsx')
      const buf = await file.arrayBuffer()
      const wb = read(buf)
      const ws = wb.Sheets[wb.SheetNames[0]]
      const raw = utils.sheet_to_json<Record<string, string>>(ws, { defval: '' })
      setRows(parseRows(raw))
    }
  }

  async function handleImport() {
    let valid = rows.filter(r => r._ok)
    if (!valid.length) return
    
    if (valid.length > remainingQuota) {
      toast.warning('Kuota Terbatas', `Hanya ${remainingQuota} produk pertama yang akan diimport.`)
      valid = valid.slice(0, remainingQuota)
    }

    setSaving(true); setProgress(0)
    const imported: Product[] = []
    const CHUNK = 20
    for (let i = 0; i < valid.length; i += CHUNK) {
      const chunk = valid.slice(i, i + CHUNK).map(r => ({
        store_id: storeId, name: r.name, price: r.price, stock: r.stock, cost_price: 0,
        category: r.category || null, description: r.description || null,
        image_url: r.image_url || null, is_active: true, is_digital: false,
      }))
      
      // Batch insert via API
      for (const item of chunk) {
        const res = await fetch('/api/products', {
          method: 'POST',
          body: JSON.stringify(item)
        })
        if (res.ok) {
          const data = await res.json()
          imported.push(data)
        }
      }
      setProgress(Math.round(((i + CHUNK) / valid.length) * 100))
    }
    setSaving(false); setDone(true)
    onImported(imported)
  }

  const validCount = rows.filter(r => r._ok).length
  const invalidCount = rows.filter(r => !r._ok).length
  const TEMPLATE_CSV = 'Nama Produk,Harga (Rp),Stok,Kategori,Deskripsi,Gambar URL\nKopi Arabica,65000,100,Kopi,Kopi premium dari Gayo,\nTeh Hijau,25000,50,Teh,,'

  return (
    <Portal>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        onClick={e => e.target === e.currentTarget && onClose()}>
        <div style={{ background: 'white', borderRadius: 24, width: '100%', maxWidth: 860, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.18)', animation: 'pop 0.2s ease' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 28px', borderBottom: '1px solid #E8E6E1', flexShrink: 0 }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 18, fontFamily: 'Sora, sans-serif' }}>Import dari Excel / CSV</p>
              <p style={{ fontSize: 12, color: '#A3A098', marginTop: 2 }}>Dukung file .xlsx, .xls, dan .csv</p>
            </div>
            <button onClick={onClose} className="btn-ghost p-2"><DuoIcon name="X" size={18} color="currentColor" /></button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px' }}>
            {!rows.length ? (
              <>
                <div onDragOver={e => { e.preventDefault(); setDragOver(true) }} onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) processFile(f) }}
                  onClick={() => fileRef.current?.click()}
                  style={{ border: `2px dashed ${dragOver ? color : '#D1CEC7'}`, background: dragOver ? `${color}08` : '#FAFAF9', borderRadius: 16, padding: '40px 24px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.15s', marginBottom: 20 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                    <DuoIcon name="FileSpreadsheet" size={26} color={color} />
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>Drag & drop file di sini</p>
                  <p style={{ fontSize: 13, color: '#6B6860', marginBottom: 14 }}>atau klik untuk pilih file</p>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 10, background: color, color: '#fff', fontSize: 13, fontWeight: 700 }}>
                    <DuoIcon name="Upload" size={14} color="#fff" /> Pilih File
                  </span>
                  <p style={{ fontSize: 11, color: '#A3A098', marginTop: 12 }}>.xlsx · .xls · .csv</p>
                  <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }}
                    onChange={e => { const f = e.target.files?.[0]; if (f) processFile(f) }} />
                </div>
                <div style={{ background: '#F5F4F1', borderRadius: 12, padding: '14px 18px' }}>
                  <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Kolom yang didukung</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    {['Nama Produk *', 'Harga (Rp) *', 'Stok', 'Kategori', 'Deskripsi', 'Gambar URL'].map((c, i) => (
                      <span key={i} style={{ padding: '3px 10px', borderRadius: 6, background: i < 2 ? color : '#E8E6E1', color: i < 2 ? '#fff' : '#6B6860', fontSize: 12, fontWeight: 600 }}>{c}</span>
                    ))}
                  </div>
                  <button onClick={() => { const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'template-produk.csv'; a.click(); URL.revokeObjectURL(url) }}
                    style={{ fontSize: 12, color, fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <DuoIcon name="Download" size={13} color={color} /> Download template CSV
                  </button>
                </div>
              </>
            ) : done ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#F0FDF4', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <DuoIcon name="CheckCircle" size={32} color="#16A34A" />
                </div>
                <p style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{validCount} produk berhasil diimport!</p>
                <p style={{ fontSize: 13, color: '#6B6860' }}>Data sudah tersimpan di database.</p>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700 }}>{fileName}</span>
                    <span style={{ padding: '2px 8px', borderRadius: 6, background: '#F0FDF4', color: '#16A34A', fontSize: 11, fontWeight: 700 }}>{validCount} valid</span>
                    {invalidCount > 0 && <span style={{ padding: '2px 8px', borderRadius: 6, background: '#FEF2F2', color: '#DC2626', fontSize: 11, fontWeight: 700 }}>{invalidCount} error</span>}
                  </div>
                  <button onClick={() => { setRows([]); setFileName('') }} style={{ fontSize: 12, color: '#6B6860', background: 'none', border: 'none', cursor: 'pointer' }}>Ganti file</button>
                </div>
                {saving && (
                  <div style={{ marginBottom: 12, background: `${color}10`, borderRadius: 10, padding: '10px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13, fontWeight: 600 }}>
                      <span>Mengimport...</span><span>{Math.min(progress, 100)}%</span>
                    </div>
                    <div style={{ height: 6, background: '#E8E6E1', borderRadius: 6 }}>
                      <div style={{ height: 6, background: color, borderRadius: 6, width: `${Math.min(progress, 100)}%`, transition: 'width 0.3s' }} />
                    </div>
                  </div>
                )}
                <div style={{ border: '1px solid #E8E6E1', borderRadius: 12, overflow: 'hidden' }}>
                  <div style={{ overflowX: 'auto', maxHeight: 360 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr style={{ background: '#F5F4F1' }}>
                          {['#', 'Nama', 'Harga', 'Stok', 'Kategori', 'Status'].map(h => (
                            <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 700, fontSize: 11, color: '#A3A098', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r, i) => (
                          <tr key={i} style={{ borderTop: '1px solid #E8E6E1', background: r._ok ? 'white' : '#FEF2F2' }}>
                            <td style={{ padding: '7px 12px', color: '#A3A098', fontSize: 11 }}>{i + 1}</td>
                            <td style={{ padding: '7px 12px', fontWeight: 600 }}>{r.name || <span style={{ color: '#DC2626' }}>—</span>}</td>
                            <td style={{ padding: '7px 12px', fontWeight: 700 }}>{r.price > 0 ? fmt(r.price) : '0'}</td>
                            <td style={{ padding: '7px 12px', color: '#6B6860' }}>{r.stock}</td>
                            <td style={{ padding: '7px 12px', color: '#6B6860' }}>{r.category || '—'}</td>
                            <td style={{ padding: '7px 12px' }}>
                              {r._ok
                                ? <span style={{ padding: '2px 8px', borderRadius: 6, background: '#F0FDF4', color: '#16A34A', fontSize: 11, fontWeight: 700 }}>✓ OK</span>
                                : <span style={{ padding: '2px 8px', borderRadius: 6, background: '#FEF2F2', color: '#DC2626', fontSize: 11, fontWeight: 700 }}>{r._err}</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
          {!done && rows.length > 0 && (
            <div style={{ display: 'flex', gap: 12, padding: '16px 28px', borderTop: '1px solid #E8E6E1', flexShrink: 0 }}>
              <button onClick={onClose} className="btn-secondary flex-1">Batal</button>
              <button onClick={handleImport} disabled={saving || validCount === 0}
                style={{ flex: 2, padding: '11px 0', borderRadius: 12, background: validCount > 0 ? color : '#D1CEC7', color: '#fff', border: 'none', fontWeight: 700, fontSize: 14, cursor: validCount > 0 ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}>
                {saving ? `Mengimport... ${Math.min(progress, 100)}%` : `Import ${validCount} Produk →`}
              </button>
            </div>
          )}
          {done && (
            <div style={{ padding: '16px 28px', borderTop: '1px solid #E8E6E1', flexShrink: 0 }}>
              <button onClick={onClose} style={{ width: '100%', padding: '11px 0', borderRadius: 12, background: color, color: '#fff', border: 'none', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>Selesai ✓</button>
            </div>
          )}
        </div>
      </div>
    </Portal>
  )
}

// ─── Product Modal ────────────────────────────────────────────────────────────
function ProductModal({ product, storeId, color, categories, onSave, onClose, isLimitReached }: {
  product: Partial<Product>; storeId: string; color: string; categories: string[]
  onSave: (p: Product) => void; onClose: () => void; isLimitReached: boolean
}) {
  const isNew = !product?.id
  const [form, setForm] = useState({
    name: product?.name || '', price: product?.price?.toString() || '',
    cost_price: product?.cost_price?.toString() || '',
    stock: product?.stock?.toString() || '', description: product?.description || '',
    image_url: product?.image_url || '', category: product?.category || '',
    is_active: product?.is_active ?? true, is_digital: product?.is_digital ?? false,
    pos_enabled: product?.pos_enabled ?? true, online_enabled: product?.online_enabled ?? true,
    weight_gram: product?.weight_gram?.toString() || '500',
    min_stock: product?.min_stock?.toString() || '5', unit: product?.unit || 'pcs',
    sku: product?.sku || '',
  })
  const [saving, setSaving] = useState(false)
  const up = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }))

  const priceNum = parseInt(form.price) || 0
  const costNum = parseInt(form.cost_price) || 0
  const marginPct = margin(priceNum, costNum)

  async function save() {
    if (isNew && isLimitReached) { toast.error('Limit Tercapai', 'Upgrade paket untuk menambah lebih banyak produk.'); return }
    if (!form.name.trim()) { toast.error('Validasi Gagal', 'Nama produk wajib diisi'); return }
    if (!form.price || isNaN(Number(form.price))) { toast.error('Validasi Gagal', 'Harga tidak valid'); return }
    setSaving(true)
    const payload = {
      store_id: storeId, name: form.name.trim(), price: parseInt(form.price),
      cost_price: parseInt(form.cost_price) || 0,
      stock: form.is_digital ? 0 : (parseInt(form.stock) || 0),
      description: form.description || null, image_url: form.image_url || null,
      category: form.category || null, is_active: form.is_active, is_digital: form.is_digital,
      pos_enabled: form.pos_enabled, online_enabled: form.online_enabled,
      weight_gram: parseInt(form.weight_gram) || 500,
      min_stock: parseInt(form.min_stock) || 0, unit: form.unit,
      sku: form.sku.trim() || null,
    }
    if (isNew) {
      const res = await fetch('/api/products', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      if (!res.ok) { toast.error('Gagal', data.error || 'Gagal menyimpan'); setSaving(false); return }
      toast.success('Berhasil', 'Produk berhasil ditambahkan!')
      onSave(data)
    } else {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      if (!res.ok) { toast.error('Gagal', data.error || 'Gagal menyimpan'); setSaving(false); return }
      toast.success('Berhasil', 'Produk berhasil diperbarui!')
      onSave(data)
    }
    onClose()
  }

  return (
    <Portal>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="modal max-w-2xl w-full mx-4" style={{ background: 'white', borderRadius: 24, width: '100%', maxWidth: 680, maxHeight: '90vh', overflowY: 'auto', padding: 28, boxShadow: '0 24px 64px rgba(0,0,0,0.18)', animation: 'pop 0.2s ease' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display font-bold text-lg">{isNew ? 'Tambah Produk' : 'Edit Produk'}</h3>
            <button onClick={onClose} className="btn-ghost p-2"><DuoIcon name="X" size={18} color="currentColor" /></button>
          </div>
          <div className="space-y-4">
            {/* Row 1: Nama produk - full width */}
            <div>
              <label className="label">Nama Produk *</label>
              <input className="input" value={form.name} onChange={e => up('name', e.target.value)} placeholder="Kopi Arabica Gayo" autoFocus />
            </div>

            {/* Row 2: Tipe Produk + Dijual Di — grid 2 kolom EQUAL */}
            <div className="grid grid-cols-2 gap-3">
              
              {/* Tipe Produk — kartu pilihan kecil */}
              <div className="border border-gray-200 rounded-xl p-3">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Tipe Produk</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button"
                    onClick={() => up('is_digital', false)}
                    className={`p-2.5 rounded-lg border-2 text-left text-xs transition-all ${
                      !form.is_digital 
                        ? 'border-primary bg-primary/5' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    style={!form.is_digital ? { borderColor: color, backgroundColor: `${color}10` } : {}}>
                    <div className="mb-1">
                      <DuoIcon name="Package" size={18} color={!form.is_digital ? color : '#A3A098'} />
                    </div>
                    <div className="font-semibold text-[11px]">Fisik</div>
                    <div className="text-[10px] text-gray-400 leading-tight">
                      Barang nyata
                    </div>
                  </button>
                  <button type="button"
                    onClick={() => up('is_digital', true)}
                    className={`p-2.5 rounded-lg border-2 text-left text-xs transition-all ${
                      form.is_digital 
                        ? 'border-primary bg-primary/5' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    style={form.is_digital ? { borderColor: '#7C3AED', backgroundColor: '#F3E8FF' } : {}}>
                    <div className="mb-1">
                      <DuoIcon name="FileText" size={18} color={form.is_digital ? '#7C3AED' : '#A3A098'} />
                    </div>
                    <div className="font-semibold text-[11px]">Digital</div>
                    <div className="text-[10px] text-gray-400 leading-tight">
                      File / konten
                    </div>
                  </button>
                </div>
              </div>

              {/* Dijual Di */}
              <div className="border border-gray-200 rounded-xl p-3">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Dijual Di</p>
                <div className="space-y-1.5">
                  <label className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors border ${
                      form.pos_enabled 
                        ? 'border-blue-200 bg-blue-50' 
                        : 'border-gray-100 hover:bg-gray-50'
                    }`}>
                    <input type="checkbox"
                      checked={form.pos_enabled}
                      onChange={e => up('pos_enabled', e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-blue-500" />
                    <div>
                      <div className="text-xs font-medium flex items-center gap-1">
                        <DuoIcon name="Monitor" size={12} color="#2563EB" /> Kasir
                        <span className="text-[9px] bg-green-500 text-white px-1 rounded-full ml-1">LIVE</span>
                      </div>
                      <div className="text-[10px] text-gray-400">Menu POS</div>
                    </div>
                  </label>
                  <label className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors border ${
                      form.online_enabled 
                        ? 'border-green-200 bg-green-50' 
                        : 'border-gray-100 hover:bg-gray-50'
                    }`}>
                    <input type="checkbox"
                      checked={form.online_enabled}
                      onChange={e => up('online_enabled', e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-green-500" />
                    <div>
                      <div className="text-xs font-medium flex items-center gap-1">
                        <DuoIcon name="Globe" size={12} color="#16A34A" /> Toko Online
                      </div>
                      <div className="text-[10px] text-gray-400">Marketplace publik</div>
                    </div>
                  </label>
                </div>
              </div>

            </div>

            {/* Harga Jual + Harga Modal - 2 kolom */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Harga Jual *</label>
                <input className="input" type="number" value={form.price} onChange={e => up('price', e.target.value)} placeholder="65000" />
              </div>
              <div>
                <label className="label">Harga Modal</label>
                <input className="input" type="number" value={form.cost_price} onChange={e => up('cost_price', e.target.value)} placeholder="0" />
              </div>
            </div>

            {marginPct !== null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: marginPct >= 0 ? '#F0FDF4' : '#FEF2F2', border: `1px solid ${marginPct >= 0 ? '#86EFAC' : '#FCA5A5'}`, borderRadius: 10, padding: '8px 14px' }}>
                <DuoIcon name="Circle" size={18} color={marginPct >= 30 ? '#16A34A' : marginPct >= 10 ? '#D97706' : '#DC2626'} fill={marginPct >= 30 ? '#16A34A' : marginPct >= 10 ? '#D97706' : '#DC2626'} />
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: marginPct >= 0 ? '#16A34A' : '#DC2626' }}>Margin {marginPct}%</span>
                  <span style={{ fontSize: 11, color: '#6B6860', marginLeft: 8 }}>Untung {fmt(priceNum - costNum)} per item</span>
                </div>
              </div>
            )}

            {/* Stok row — 4 kolom proporsional, hanya kalau Fisik */}
            {!form.is_digital ? (
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="label text-xs">Stok</label>
                  <input className="input" type="number" value={form.stock} onChange={e => up('stock', e.target.value)} placeholder="0" />
                </div>
                <div>
                  <label className="label text-xs">Min Stok</label>
                  <input className="input" type="number" value={form.min_stock} onChange={e => up('min_stock', e.target.value)} placeholder="5" />
                </div>
                <div>
                  <label className="label text-xs">Satuan</label>
                  <select className="input" value={form.unit} onChange={e => up('unit', e.target.value)}>
                    <option value="pcs">pcs</option>
                    <option value="kg">kg</option>
                    <option value="gram">gram</option>
                    <option value="liter">liter</option>
                    <option value="box">box</option>
                    <option value="lusin">lusin</option>
                  </select>
                </div>
                <div>
                  <label className="label text-xs">Berat (gr)</label>
                  <input className="input" type="number" min="1" value={form.weight_gram} onChange={e => up('weight_gram', e.target.value)} placeholder="500" />
                </div>
              </div>
            ) : (
              <div style={{ background: '#F3E8FF', border: '1px solid #DDD6FE', borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <DuoIcon name="Infinity" size={20} color="#7C3AED" />
                <div>
                  <p style={{ fontSize: 12, fontWeight: 700, color: '#7C3AED' }}>Stok Tidak Terbatas</p>
                  <p style={{ fontSize: 11, color: '#6B6860' }}>Produk digital bisa dijual berulang kali.</p>
                </div>
              </div>
            )}

            {/* Kategori + SKU — 2 kolom */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label text-xs">Kategori</label>
                <input className="input" list="modal-cat-list" value={form.category} onChange={e => up('category', e.target.value)} placeholder="Kopi, Teh..." />
                <datalist id="modal-cat-list">{categories.map(c => <option key={c} value={c} />)}</datalist>
              </div>
              <div>
                <label className="label text-xs">SKU Internal</label>
                <input className="input" value={form.sku} onChange={e => up('sku', e.target.value)} placeholder="Mis. KOP-01" />
              </div>
            </div>

            {/* Row 6: Deskripsi - full width */}
            <div>
              <label className="label">Deskripsi Produk</label>
              <textarea className="input resize-none py-2" rows={3} value={form.description} onChange={e => up('description', e.target.value)} placeholder="Jelaskan detail produk (opsional)..." />
            </div>

            {/* Row 7: Gambar - full width */}
            <div>
              <label className="label">Gambar (Opsional)</label>
              <ImageInput value={form.image_url} onChange={v => up('image_url', v)} storeId={storeId} productId={product?.id} />
            </div>

            {/* Row 8: Status aktif - full width */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl mt-2">
              <div>
                <div className="text-sm font-medium">Status Produk Aktif</div>
                <div className="text-xs text-gray-400">
                  Produk nonaktif tidak muncul di mana pun
                </div>
              </div>
              <button 
                onClick={() => up('is_active', !form.is_active)} 
                className="relative w-11 h-6 rounded-full transition-all duration-200" 
                style={{ background: form.is_active ? color : '#D1CEC7' }}
              >
                <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200" style={{ left: form.is_active ? '22px' : '2px' }} />
              </button>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button onClick={onClose} className="btn-secondary flex-1">Batal</button>
              <button onClick={save} disabled={saving} className="flex-[2] py-2.5 rounded-xl font-bold text-white disabled:opacity-60" style={{ background: color }}>
                {saving ? 'Menyimpan...' : isNew ? 'Tambah Produk' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
type FilterKey = 'all' | 'active' | 'inactive' | 'stok-menipis' | 'digital' | 'physical' | 'kasir' | 'online'

export default function ProductsClient({ store, initialProducts, planFeatures, initialCategories = [] }: { 
  store: Store; 
  initialProducts: Product[]; 
  planFeatures: any[];
  initialCategories?: Category[];
}) {
  const color = store.primary_color || '#2563EB'
  
  // Dynamic enforcement from database
  const maxProductsFeature = planFeatures.find(f => f.feature_key === 'max_products')
  const maxProducts = maxProductsFeature?.enabled ? (maxProductsFeature.limit_value || 999999) : 10
  
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [editing, setEditing] = useState<Partial<Product> | undefined>(undefined)
  const [showImport, setShowImport] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [categoryRows, setCategoryRows] = useState<Category[]>(initialCategories)
  const [showCategories, setShowCategories] = useState(false)

  const productCount = products.length
  const isLimitReached = productCount >= maxProducts
  const remainingQuota = Math.max(0, maxProducts - productCount)

  const filtered = products.filter(p => {
    const ms = p.name.toLowerCase().includes(search.toLowerCase()) || (p.category || '').toLowerCase().includes(search.toLowerCase())
    const mf = filter === 'all'
      || (filter === 'active' && p.is_active)
      || (filter === 'inactive' && !p.is_active)
      || (filter === 'physical' && !p.is_digital)
      || (filter === 'digital' && p.is_digital)
      || (filter === 'kasir' && p.pos_enabled === true)
      || (filter === 'online' && p.online_enabled === true)
      || (filter === 'stok-menipis' && !p.is_digital && p.stock <= p.min_stock)
    return ms && mf
  })

  async function toggleStatus(p: Product) {
    await fetch(`/api/products/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !p.is_active })
    })
    setProducts(ps => ps.map(x => x.id === p.id ? { ...x, is_active: !x.is_active } : x))
  }

  async function deleteProduct(id: string) {
    if (!confirm('Hapus produk ini?')) return
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Gagal menghapus produk'); return }
    setProducts(ps => ps.filter(p => p.id !== id))
    toast.success('Produk dihapus')
  }

  async function duplicateProduct(p: Product) {
    if (isLimitReached) { toast.error('Limit Tercapai', 'Anda tidak dapat menduplikat produk karena limit telah tercapai.'); return }
    const res = await fetch('/api/products', {
      method: 'POST',
      body: JSON.stringify({
        store_id: p.store_id, name: `${p.name} (Salinan)`, price: p.price,
        cost_price: p.cost_price, stock: p.stock, description: p.description,
        image_url: p.image_url, category: p.category,
        is_active: false, is_digital: p.is_digital,
      })
    })
    const data = await res.json()
    if (!res.ok) { toast.error('Gagal menduplikat produk'); return }
    setProducts(ps => [data, ...ps])
    toast.success(`"${p.name}" berhasil diduplikat`)
  }

  async function exportExcel() {
    const { utils, writeFile } = await import('xlsx')
    const rows = filtered.map(p => ({
      'Nama Produk': p.name,
      'Kategori': p.category || '',
      'Harga Jual': p.price,
      'Harga Modal': p.cost_price || 0,
      'Margin (%)': p.cost_price ? margin(p.price, p.cost_price) ?? '' : '',
      'Stok': p.is_digital ? '∞' : p.stock,
      'Tipe': p.is_digital ? 'Digital' : 'Fisik',
      'Status': p.is_active ? 'Aktif' : 'Nonaktif',
      'Deskripsi': p.description || '',
    }))
    const ws = utils.json_to_sheet(rows)
    const wb = utils.book_new()
    utils.book_append_sheet(wb, ws, 'Produk')
    writeFile(wb, `produk-${store.name}-${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast.success(`${filtered.length} produk diekspor`)
  }

  const handleSave = useCallback((p: Product) => {
    setProducts(ps => ps.find(x => x.id === p.id) ? ps.map(x => x.id === p.id ? p : x) : [p, ...ps])
    toast.success(`"${p.name}" berhasil disimpan`)
  }, [])

  const handleQuickSave = useCallback((p: Product) => {
    setProducts(ps => [p, ...ps])
    toast.success(`"${p.name}" ditambahkan`)
  }, [])

  const handleImported = useCallback((imported: Product[]) => {
    setProducts(ps => [...imported, ...ps])
    toast.success(`${imported.length} produk berhasil diimport`)
  }, [])

  const lowCount = products.filter(p => !p.is_digital && p.stock <= p.min_stock).length
  const digitalCount = products.filter(p => p.is_digital).length
  const categories = Array.from(new Set([
    ...categoryRows.filter(c => c.is_active !== false).map(c => c.name),
    ...(products.map(p => p.category).filter(Boolean) as string[]),
  ]))

  // Filter groups config
  const statusFilters: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'Semua' },
    { key: 'active', label: 'Aktif' },
    { key: 'inactive', label: 'Nonaktif' },
  ]
  const typeFilters: { key: FilterKey; label: string; icon: string }[] = [
    { key: 'physical', label: 'Fisik', icon: 'Package' },
    { key: 'digital', label: 'Digital', icon: 'FileText' },
  ]
  const channelFilters: { key: FilterKey; label: string; icon: string; color: string }[] = [
    { key: 'kasir', label: 'Kasir', icon: 'Monitor', color: '#2563EB' },
    { key: 'online', label: 'Online', icon: 'Globe', color: '#16A34A' },
  ]

  const pillStyle = (active: boolean, activeColor = color): React.CSSProperties => ({
    padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
    background: active ? activeColor : '#F5F4F1',
    color: active ? '#fff' : '#6B6860',
    border: `1.5px solid ${active ? activeColor : '#E8E6E1'}`,
    cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  })

  const subtitle = 
    filter === 'kasir' ? `${filtered.length} produk di Kasir` :
    filter === 'online' ? `${filtered.length} produk di Toko Online` :
    `${products.length} total · ${products.filter(p => p.is_active).length} aktif`

  return (
    <div className="fade-in">
      {/* Toast */}

      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold mb-1">Manajemen Produk</h1>
          <p className="text-sm text-[#6B6860]">{subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => setShowCategories(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 12, background: '#F5F4F1', color: '#1A1916', border: '1.5px solid #E8E6E1', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            <DuoIcon name="Tag" size={14} color="#1A1916" /> Kategori
          </button>
          <button onClick={() => setShowImport(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 12, background: '#F0FDF4', color: '#16A34A', border: '1.5px solid #86EFAC', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            <DuoIcon name="FileSpreadsheet" size={14} color="#16A34A" /> Import
          </button>
          <button onClick={exportExcel}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 12, background: '#F0FDF4', color: '#16A34A', border: '1.5px solid #86EFAC', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            <DuoIcon name="Download" size={14} color="#16A34A" /> Export
          </button>
          <button onClick={() => isLimitReached ? toast.error('Limit Tercapai', 'Batas produk paket Trial adalah 10.') : setShowQuickAdd(v => !v)} className="hidden md:flex"
            style={{ alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 12, background: isLimitReached ? '#F5F4F1' : (showQuickAdd ? color : `${color}15`), color: isLimitReached ? '#A3A098' : (showQuickAdd ? '#fff' : color), border: `1.5px solid ${isLimitReached ? '#E8E6E1' : `${color}40`}`, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}>
            <DuoIcon name={isLimitReached ? 'Lock' : 'Zap'} size={14} color={isLimitReached ? '#A3A098' : (showQuickAdd ? '#fff' : color)} />
            {isLimitReached ? 'Limit' : (showQuickAdd ? 'Tutup' : '+ Cepat')}
          </button>
          <button onClick={() => isLimitReached ? toast.error('Limit Tercapai', 'Silakan hapus produk atau upgrade paket Anda.') : setEditing({})}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 12, background: isLimitReached ? '#F5F4F1' : color, color: isLimitReached ? '#A3A098' : '#fff', border: isLimitReached ? '1.5px solid #E8E6E1' : 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            <DuoIcon name={isLimitReached ? 'Lock' : 'Plus'} size={14} color={isLimitReached ? '#A3A098' : '#fff'} /> 
            {isLimitReached ? 'Max' : '+ Produk'}
          </button>
        </div>
      </div>

      {/* ── Filter bar ── */}
      <div style={{ background: 'white', border: '1px solid #E8E6E1', borderRadius: 16, padding: '12px 16px', marginBottom: 16 }}>
        {/* Search */}
        <div className="relative mb-3">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A3A098]">
            <DuoIcon name="Search" size={16} color="currentColor" />
          </div>
          <input className="input pl-9" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama atau kategori..." />
        </div>

        {/* Filter groups */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {/* Status group */}
          <div style={{ display: 'flex', gap: 4 }}>
            {statusFilters.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)} style={pillStyle(filter === f.key)}>{f.label}</button>
            ))}
          </div>

          {/* Divider */}
          <div style={{ width: 1, height: 20, background: '#E8E6E1', margin: '0 4px', flexShrink: 0 }} />

          {/* Type group */}
          <div style={{ display: 'flex', gap: 4 }}>
            {typeFilters.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                style={{ ...pillStyle(filter === f.key, f.key === 'digital' ? '#7C3AED' : color), display: 'flex', alignItems: 'center', gap: 5 }}>
                <DuoIcon name={f.icon as any} size={12} color={filter === f.key ? '#fff' : (f.key === 'digital' ? '#7C3AED' : '#6B6860')} />
                {f.label}
                {f.key === 'digital' && digitalCount > 0 && (
                  <span style={{ marginLeft: 3, background: filter === f.key ? 'rgba(255,255,255,0.3)' : '#7C3AED', color: '#fff', borderRadius: 10, padding: '0 5px', fontSize: 10, fontWeight: 800 }}>{digitalCount}</span>
                )}
              </button>
            ))}
          </div>

          <div style={{ width: 1, height: 20, background: '#E8E6E1', margin: '0 4px', flexShrink: 0 }} />

          {/* Channel group */}
          <div style={{ display: 'flex', gap: 4 }}>
            {channelFilters.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                style={{ ...pillStyle(filter === f.key, f.color), display: 'flex', alignItems: 'center', gap: 5 }}>
                <DuoIcon name={f.icon as any} size={12} color={filter === f.key ? '#fff' : f.color} />
                {f.label}
              </button>
            ))}
          </div>

          {/* Divider */}
          <div style={{ width: 1, height: 20, background: '#E8E6E1', margin: '0 4px', flexShrink: 0 }} />

          {/* Stok menipis */}
          <button onClick={() => setFilter(filter === 'stok-menipis' ? 'all' : 'stok-menipis')}
            style={{ ...pillStyle(filter === 'stok-menipis', '#D97706'), display: 'flex', alignItems: 'center', gap: 5 }}>
            <DuoIcon name="AlertTriangle" size={12} color={filter === 'stok-menipis' ? '#fff' : '#D97706'} />
            Stok Menipis
            {lowCount > 0 && (
              <span style={{ marginLeft: 3, background: filter === 'stok-menipis' ? 'rgba(255,255,255,0.3)' : '#D97706', color: '#fff', borderRadius: 10, padding: '0 5px', fontSize: 10, fontWeight: 800 }}>{lowCount}</span>
            )}
          </button>

          {/* Result count */}
          {(search || filter !== 'all') && (
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#A3A098' }}>
              {filtered.length} hasil
              <button onClick={() => { setSearch(''); setFilter('all') }}
                style={{ marginLeft: 8, fontSize: 11, color: '#6B6860', background: '#F5F4F1', border: 'none', borderRadius: 6, padding: '2px 8px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
                Reset
              </button>
            </span>
          )}
        </div>
      </div>

      {showQuickAdd && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', background: `${color}10`, border: `1px solid ${color}30`, borderRadius: 10, marginBottom: 12, fontSize: 12, color: '#6B6860' }}>
          <DuoIcon name="Zap" size={13} color={color} />
          <span><strong style={{ color }}>Tab</strong> pindah · <strong style={{ color }}>Enter</strong> simpan · <strong style={{ color }}>Esc</strong> batal — tambah berturut-turut tanpa klik</span>
        </div>
      )}

      {/* Table Desktop */}
      <div className="card overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-th">Produk</th>
                <th className="table-th">Kategori</th>
                <th className="table-th">Harga & Margin</th>
                <th className="table-th">Stok</th>
                <th className="table-th">Gambar</th>
                <th className="table-th">Status</th>
                <th className="table-th">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {showQuickAdd && (
                <QuickAddRow color={color} storeId={store.id} categories={categories} onSave={handleQuickSave} onCancel={() => setShowQuickAdd(false)} isLimitReached={isLimitReached} />
              )}
              {filtered.map(p => {
                const mg = margin(p.price, p.cost_price)
                return (
                  <tr key={p.id} className="hover:bg-[#FAFAF9] transition-colors"
                    style={p.is_digital ? { borderLeft: '3px solid #7C3AED' } : { borderLeft: '3px solid transparent' }}>
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <ProductImage 
                          src={p.image_url} 
                          alt={p.name} 
                          isDigital={p.is_digital} 
                          color={color} 
                          size={40} 
                          style={{ borderRadius: 12 }} 
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <p className="font-semibold text-sm">{p.name}</p>
                            <span style={{ fontSize: 9, fontWeight: 800, padding: '1px 6px', borderRadius: 5,
                              background: p.is_digital ? '#F3E8FF' : `${color}15`,
                              color: p.is_digital ? '#7C3AED' : color,
                              textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              {p.is_digital ? 'Digital' : 'Fisik'}
                            </span>
                          </div>
                          <p className="text-xs text-[#A3A098] max-w-[180px] truncate">{p.description || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td"><span className="badge badge-muted">{p.category || '—'}</span></td>
                    <td className="table-td">
                      <p className="font-bold text-sm">{fmt(p.price)}</p>
                      {p.cost_price > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <span style={{ fontSize: 10, color: '#A3A098' }}>Modal {fmt(p.cost_price)}</span>
                          {mg !== null && (
                            <span style={{ fontSize: 10, fontWeight: 700, padding: '0 5px', borderRadius: 4,
                              background: mg >= 30 ? '#F0FDF4' : mg >= 10 ? '#FFFBEB' : '#FEF2F2',
                              color: mg >= 30 ? '#16A34A' : mg >= 10 ? '#D97706' : '#DC2626' }}>
                              {mg}%
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="table-td">
                      {p.is_digital
                        ? <span style={{ fontWeight: 700, color: '#7C3AED', fontSize: 16 }} title="Stok tak terbatas">∞</span>
                        : <>
                            <span style={{ fontWeight: 700, color: p.stock === 0 ? '#DC2626' : p.stock < 5 ? '#D97706' : '#16A34A' }}>{p.stock}</span>
                            {p.stock === 0 && <span className="badge badge-danger ml-2" style={{ fontSize: 9 }}>Habis</span>}
                          </>}
                    </td>
                    <td className="table-td">
                      <ProductImage src={p.image_url} alt={p.name} size={36} style={{ borderRadius: 8, border: '1px solid #E8E6E1' }} />
                    </td>
                    <td className="table-td">
                      <div className="flex flex-col gap-2 items-start">
                        {/* Toggle aktif/nonaktif berdasarkan is_active */}
                        <button
                          onClick={() => toggleStatus(p)}
                          className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${
                            p.is_active ? 'bg-[#16A34A]' : 'bg-gray-200'
                          }`}
                          style={p.is_active ? { background: color } : {}}
                        >
                          <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform mt-0.5 ${
                            p.is_active ? 'translate-x-4' : 'translate-x-0.5'
                          }`} />
                        </button>
                        
                        {/* Availability badges */}
                        <div className="flex gap-1">
                          {p.pos_enabled && (
                            <span className="text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-md font-medium whitespace-nowrap border border-blue-100 flex items-center gap-1">
                              Kasir
                            </span>
                          )}
                          {p.online_enabled && (
                            <span className="text-[9px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded-md font-medium whitespace-nowrap border border-green-100 flex items-center gap-1">
                              Online
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => setEditing(p)} className="btn-ghost p-2" title="Edit">
                          <DuoIcon name="Edit3" size={16} color="currentColor" />
                        </button>
                        <button onClick={() => duplicateProduct(p)} className="btn-ghost p-2" title="Duplikat">
                          <DuoIcon name="Copy" size={16} color="currentColor" />
                        </button>
                        <button onClick={() => deleteProduct(p.id)} className="btn-danger p-2" title="Hapus">
                          <DuoIcon name="Trash2" size={16} color="currentColor" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && !showQuickAdd && (
                <tr>
                  <td colSpan={7} className="table-td text-center py-14 text-[#A3A098]">
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                      <DuoIcon name="Package" size={36} color="#A3A098" />
                      <p className="text-sm">{search || filter !== 'all' ? 'Tidak ada produk yang cocok' : 'Belum ada produk'}</p>
                      {!search && filter === 'all' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button onClick={() => setShowQuickAdd(true)} style={{ padding: '8px 18px', borderRadius: 10, background: color, color: '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>+ Tambah Produk</button>
                          <button onClick={() => setShowImport(true)} style={{ padding: '8px 18px', borderRadius: 10, background: '#F0FDF4', color: '#16A34A', border: '1.5px solid #86EFAC', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Import Excel</button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div style={{ padding: '10px 16px', borderTop: '0.5px solid #E8E6E1', fontSize: 12, color: '#A3A098', display: 'flex', justifyContent: 'space-between' }}>
            <span>Menampilkan {filtered.length} dari {products.length} produk</span>
            {showQuickAdd && <span style={{ color, fontWeight: 600 }}>Mode input cepat · Enter simpan · Esc batal</span>}
          </div>
        )}
      </div>

      {/* Grid Mobile */}
      <div className="grid grid-cols-2 gap-3 md:hidden">
        {filtered.map(p => {
          return (
            <div key={p.id} className="bg-white rounded-xl border border-[#E8E6E1] overflow-hidden flex flex-col relative" style={{ opacity: p.is_active ? 1 : 0.6 }}>
              <div className="aspect-square bg-[#F5F4F1] relative">
                <ProductImage 
                  src={p.image_url} 
                  alt={p.name} 
                  isDigital={p.is_digital} 
                  color={color} 
                  size={400} // Large size for mobile grid
                  style={{ width: '100%', height: '100%', borderRadius: 0 }} 
                />
                <div className="absolute top-2 left-2 flex flex-col gap-1">
                  {p.is_digital && <span className="px-1.5 py-0.5 rounded bg-[#7C3AED] text-white text-[9px] font-bold">DIGITAL</span>}
                  {!p.is_active && <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[9px] font-bold">NONAKTIF</span>}
                </div>
              </div>
              
              <div className="p-2.5 flex flex-col flex-1">
                <p className="font-bold text-[12px] leading-tight mb-1 line-clamp-2">{p.name}</p>
                <p className="font-bold text-[13px] text-black mb-1.5 mt-auto">{fmt(p.price)}</p>
                
                <div className="flex items-center justify-between mt-1">
                  {p.is_digital ? (
                    <span className="text-[10px] text-[#7C3AED] font-bold">∞ Stok</span>
                  ) : (
                    <span className="text-[10px] font-bold" style={{ color: p.stock === 0 ? '#DC2626' : p.stock < 5 ? '#D97706' : '#16A34A' }}>
                      {p.stock === 0 ? 'Habis' : `Stok: ${p.stock}`}
                    </span>
                  )}
                  <button onClick={() => setEditing(p)} className="p-1.5 rounded-md bg-[#F5F4F1] text-[#1A1916]">
                    <DuoIcon name="Edit3" size={14} color="currentColor" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
        {filtered.length === 0 && (
          <div className="col-span-2 text-center py-10 bg-white rounded-xl border border-[#E8E6E1]">
            <p className="text-sm text-[#A3A098]">Tidak ada produk yang cocok</p>
          </div>
        )}
      </div>

      {editing !== undefined && (
        <ProductModal product={editing} storeId={store.id} color={color} categories={categories} onSave={handleSave} onClose={() => setEditing(undefined)} isLimitReached={isLimitReached} />
      )}
      {showCategories && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.4)' }} onClick={() => setShowCategories(false)}>
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-end mb-2">
              <button onClick={() => setShowCategories(false)} className="px-3 py-1.5 rounded-lg bg-white text-sm font-bold">Tutup</button>
            </div>
            <ProductSettingsSection
              store={store}
              categories={categoryRows}
              hideTax
              onCategoriesChange={setCategoryRows}
              onStoreUpdate={() => {}}
              toast={(msg, type) => type === 'error' ? toast.error('Gagal', msg) : toast.success(msg)}
            />
          </div>
        </div>
      )}
      {showImport && (
        <ImportModal color={color} storeId={store.id} remainingQuota={remainingQuota} onImported={handleImported} onClose={() => setShowImport(false)} />
      )}
    </div>
  )
}
