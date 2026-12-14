'use client'
import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { contrastColor } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'
import type { Store, Banner } from '@/types'

interface Props { store: Store; toast: ToastFn; banners: Banner[] }

const EMPTY: Omit<Banner, 'id' | 'store_id'> = {
  title: '', subtitle: '', link_url: '', image_url: '', is_active: true, sort_order: 0,
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} className="toggle flex-shrink-0"
      style={{ background: checked ? '#22C55E' : '#D1CEC7' }}>
      <span className="toggle-thumb" style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}/>
    </button>
  )
}

async function processBannerImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      
      const TARGET_WIDTH = 1200
      const TARGET_HEIGHT = 300
      const TARGET_RATIO = TARGET_WIDTH / TARGET_HEIGHT // 4:1
      
      const srcWidth = img.width
      const srcHeight = img.height
      const srcRatio = srcWidth / srcHeight
      
      let cropWidth = srcWidth
      let cropHeight = srcHeight
      let offsetX = 0
      let offsetY = 0
      
      // Calculate crop dimensions for center crop strategy
      // If the source image is wider than 4:1, crop the left and right edges
      if (srcRatio > TARGET_RATIO) {
        cropWidth = srcHeight * TARGET_RATIO
        offsetX = (srcWidth - cropWidth) / 2
      } 
      // If the source image is taller than 4:1, crop the top and bottom edges
      else if (srcRatio < TARGET_RATIO) {
        cropHeight = srcWidth / TARGET_RATIO
        offsetY = (srcHeight - cropHeight) / 2
      }
      
      const canvas = document.createElement('canvas')
      canvas.width = TARGET_WIDTH
      canvas.height = TARGET_HEIGHT
      const ctx = canvas.getContext('2d')
      
      if (!ctx) return reject(new Error('Canvas context not available'))
      
      // Draw the cropped center portion exactly scaled to 1200x300
      ctx.drawImage(img, offsetX, offsetY, cropWidth, cropHeight, 0, 0, TARGET_WIDTH, TARGET_HEIGHT)
      
      // Encode to WebP to reduce size while retaining quality
      // We start at 85% quality and degrade down to 60% if necessary to fit the 2MB limit
      const limitBytes = 2 * 1024 * 1024
      let quality = 0.85
      const minQuality = 0.60
      const step = 0.05
      
      const attemptEncode = () => {
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Failed to encode image'))
            
            if (blob.size <= limitBytes || quality <= minQuality) {
              resolve(blob)
            } else {
              quality -= step
              attemptEncode()
            }
          },
          'image/webp',
          quality
        )
      }
      
      attemptEncode()
    }
    
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('File gambar tidak valid'))
    }
    
    img.src = objectUrl
  })
}

export default function BannerSection({ store, toast, banners: initial }: Props) {
  const [banners, setBanners] = useState<Banner[]>(initial)
  const [modal, setModal]     = useState<Partial<Banner> | null>(null)
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null)
  const [saving, setSaving]   = useState(false)
  
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const color   = store.primary_color || '#2563EB'
  const onColor = contrastColor(color)
  const isNew   = !modal?.id

  useEffect(() => {
    document.body.style.overflow = modal ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [modal])

  function openNew() { setModal({ ...EMPTY, sort_order: banners.length }); setPendingBlob(null) }
  function openEdit(b: Banner) { setModal({ ...b }); setPendingBlob(null) }
  function closeModal() { setModal(null); setPendingBlob(null) }

  const up = (k: keyof Banner, v: any) => setModal(m => m ? { ...m, [k]: v } : m)

  async function uploadImage(blob: Blob): Promise<string> {
    const formData = new FormData()
    formData.append('file', blob, 'banner.webp')
    formData.append('folder', 'banners')
    formData.append('storeId', store.id)

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    return data.url
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return toast('Harus file gambar (JPG/PNG/WebP)', 'error')
    
    setUploading(true)
    try {
      const processedBlob = await processBannerImage(file)
      
      // Make a local preview URL
      const previewUrl = URL.createObjectURL(processedBlob)
      up('image_url', previewUrl)
      setPendingBlob(processedBlob)
      
    } catch (err: any) {
      toast(err.message || 'Gagal memproses gambar', 'error')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function saveBanner() {
    if (!modal?.image_url) return toast('Gambar wajib diupload', 'error')
    setSaving(true)
    
    try {
      let finalImageUrl = modal.image_url
      
      if (pendingBlob) {
        finalImageUrl = await uploadImage(pendingBlob)
      }

      const payload = {
        store_id: store.id,
        title: modal.title || null,
        subtitle: modal.subtitle || null,
        link_url: modal.link_url || null,
        image_url: finalImageUrl,
        is_active: modal.is_active ?? true,
        sort_order: modal.sort_order ?? banners.length,
      }
  
      if (isNew) {
        const res = await fetch('/api/banners', {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        
        setBanners([...banners, data])
        toast('Banner ditambahkan')
        closeModal()
      } else {
        const res = await fetch(`/api/banners/${modal.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)

        setBanners(banners.map(b => b.id === data.id ? data : b))
        toast('Banner disimpan')
        closeModal()
      }
    } catch (err: any) {
      toast(err.message || 'Terjadi kesalahan saat menyimpan banner', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteBanner(id: string) {
    if (!confirm('Hapus banner ini?')) return
    try {
      const res = await fetch(`/api/banners/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      setBanners(banners.filter(b => b.id !== id))
      toast('Banner dihapus')
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  async function toggleActive(b: Banner) {
    try {
      const res = await fetch(`/api/banners/${b.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !b.is_active })
      })
      if (!res.ok) throw new Error('Gagal update')
      setBanners(prev => prev.map(x => x.id === b.id ? { ...x, is_active: !x.is_active } : x))
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display font-bold text-lg">Banner Toko</h2>
          <p className="text-sm text-[#6B6860]">{banners.length}/{store.max_banners || 5} banner aktif di toko Anda</p>
        </div>
        {banners.length >= (store.max_banners || 5) ? (
          <div className="flex items-center gap-2 p-2 bg-orange-50 rounded-xl border border-orange-100">
            <DuoIcon name="Lock" size={14} color="#C4622A" />
            <span className="text-[11px] text-orange-800 font-medium">Limit! Upgrade ke Pro</span>
          </div>
        ) : (
          <button onClick={openNew} className="btn text-sm font-bold px-4 py-2" style={{ background: color, color: onColor }}>
            + Tambah
          </button>
        )}
      </div>

      {banners.length === 0 ? (
        <div className="card p-12 text-center text-[#A3A098] flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F5F4F1] flex items-center justify-center mb-4">
            <DuoIcon name="Image" size={32} color="#A3A098" />
          </div>
          <p className="font-semibold text-sm mb-1">Belum ada banner</p>
          <p className="text-xs">Tambahkan banner untuk menarik pembeli</p>
        </div>
      ) : (
        <div className="space-y-3">
          {banners.map(b => (
            <div key={b.id} className="card p-4 flex items-center gap-4">
              <img src={b.image_url} alt="Banner" className="w-32 h-16 object-cover rounded-lg bg-[#F3F2EF]" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{b.title || 'Tanpa Judul'}</p>
                <p className="text-xs text-[#6B6860] truncate">{b.link_url || 'Tanpa link URL'}</p>
              </div>
              <Toggle checked={b.is_active} onChange={() => toggleActive(b)}/>
              <button onClick={() => openEdit(b)} className="btn-ghost text-xs px-2 py-1">Edit</button>
              <button onClick={() => deleteBanner(b.id)} className="btn-danger text-xs px-2 py-1">Hapus</button>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={closeModal} />
          <div style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', position: 'relative' }} onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white rounded-t-2xl flex items-center justify-between px-6 pt-5 pb-4 border-b border-[#F3F2EF] z-10">
              <h3 className="font-display font-bold text-lg">{isNew ? 'Tambah Banner' : 'Edit Banner'}</h3>
              <button onClick={closeModal} className="btn-ghost p-1.5 -mr-1">
                <DuoIcon name="X" size={18} color="currentColor" />
              </button>
            </div>
            <div className="px-6 pb-6 pt-4 space-y-4">
              <div>
                <label className="label">Upload Gambar Banner (Rasio 4:1)</label>
                {modal.image_url ? (
                  <div className="relative mb-2">
                    <img src={modal.image_url} alt="Preview" className="w-full h-32 object-cover rounded-xl border border-[#E8E6E1]" />
                    <button onClick={() => up('image_url', '')} className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs">✕</button>
                  </div>
                ) : (
                  <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-[#E8E6E1] rounded-xl p-6 text-center cursor-pointer hover:border-[#A3A098] transition-colors bg-[#FAFAF9] flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center mb-2 shadow-sm">
                      <DuoIcon name="Camera" size={20} color="#6B6860" />
                    </div>
                    <p className="text-sm font-semibold mb-1">{uploading ? 'Mengupload...' : 'Klik untuk upload gambar'}</p>
                    <p className="text-xs text-[#9CA3AF]">JPG/PNG/WebP, Max 2MB (1200x300px)</p>
                  </div>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Judul Teks (Opsional)</label>
                  <input className="input" value={modal.title || ''} onChange={e => up('title', e.target.value)} placeholder="Promo Spesial!" />
                </div>
                <div>
                  <label className="label">Sub-judul (Opsional)</label>
                  <input className="input" value={modal.subtitle || ''} onChange={e => up('subtitle', e.target.value)} placeholder="Diskon s/d 50%" />
                </div>
              </div>
              <div>
                <label className="label">Link URL (Opsional)</label>
                <input className="input" value={modal.link_url || ''} onChange={e => up('link_url', e.target.value)} placeholder="https://..." />
                <p className="text-[11px] text-[#A3A098] mt-1">URL yang dituju saat banner diklik pembeli</p>
              </div>
              <div className="flex gap-3 pt-4 border-t border-[#F3F2EF]">
                <button onClick={closeModal} className="btn-secondary flex-1">Batal</button>
                <button onClick={saveBanner} disabled={saving || uploading} className="btn flex-1 flex justify-center" style={{ background: color, color: onColor, opacity: saving || uploading ? 0.7 : 1 }}>{saving ? 'Menyimpan...' : 'Simpan Banner'}</button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
