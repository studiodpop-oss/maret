'use client'
import { SUBDOMAIN_SUFFIX } from '@/lib/constants'
import { useState, useRef, useEffect } from 'react'
import type { Store } from '@/types'
import { contrastColor } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'

interface Village { code: string; name: string; district: string; city: string; province: string }

interface Props {
  store: Store
  toast: ToastFn
  onStoreUpdate: (s: Store) => void
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} className="toggle flex-shrink-0"
      style={{ background: checked ? '#22C55E' : '#D1CEC7' }}>
      <span className="toggle-thumb" style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}/>
    </button>
  )
}

export default function ProfileSection({ store: initial, toast, onStoreUpdate }: Props) {
  const [form, setForm] = useState({
    name:            initial.name,
    description:     initial.description     ?? '',
    subdomain:       initial.subdomain,
    phone:           initial.phone           ?? '',
    whatsapp_number: initial.whatsapp_number ?? '',
    instagram_url:   initial.instagram_url   ?? '',
    address:         initial.address         ?? '',
    city:            initial.city            ?? '',
    province:        initial.province        ?? '',
    postal_code:     initial.postal_code     ?? '',
    logo_url:        initial.logo_url,
    is_open:         initial.is_open         ?? true,
  })
  const [villageSearch, setVillageSearch]   = useState(initial.village_name ?? '')
  const [villageSuggestions, setVillageSuggestions] = useState<Village[]>([])
  const [villageLoading, setVillageLoading] = useState(false)
  const [villageOpen, setVillageOpen]       = useState(false)
  const [selectedVillage, setSelectedVillage] = useState<{ code: string; name: string } | null>(
    initial.village_code ? { code: initial.village_code, name: initial.village_name ?? '' } : null
  )
  
  // RajaOngkir City
  const [citySearch, setCitySearch] = useState(initial.rajaongkir_origin_city_name ?? '')
  const [citySuggestions, setCitySuggestions] = useState<any[]>([])
  const [cityLoading, setCityLoading] = useState(false)
  const [cityOpen, setCityOpen] = useState(false)
  const [selectedCity, setSelectedCity] = useState<{ id: string; name: string } | null>(
    initial.rajaongkir_origin_city_id ? { id: initial.rajaongkir_origin_city_id, name: initial.rajaongkir_origin_city_name ?? '' } : null
  )

  const villageDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cityDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [saving, setSaving]     = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const color   = initial.primary_color || '#2563EB'
  const onColor = contrastColor(color)

  const up = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }))

  // Village Search
  useEffect(() => {
    if (villageDebounceRef.current) clearTimeout(villageDebounceRef.current)
    if (villageSearch.length < 3) { setVillageSuggestions([]); return }
    if (selectedVillage && villageSearch === selectedVillage.name) return
    villageDebounceRef.current = setTimeout(async () => {
      setVillageLoading(true)
      try {
        const res = await fetch(`/api/villages?search=${encodeURIComponent(villageSearch)}`)
        const json = await res.json()
        setVillageSuggestions(json.data || [])
        setVillageOpen(true)
      } finally {
        setVillageLoading(false)
      }
    }, 500)
  }, [villageSearch])

  // RajaOngkir City Search
  useEffect(() => {
    if (cityDebounceRef.current) clearTimeout(cityDebounceRef.current)
    if (citySearch.length < 3) { setCitySuggestions([]); return }
    if (selectedCity && citySearch === selectedCity.name) return
    cityDebounceRef.current = setTimeout(async () => {
      setCityLoading(true)
      try {
        const res = await fetch(`/api/shipping/cities?search=${encodeURIComponent(citySearch)}`)
        const json = await res.json()
        setCitySuggestions(json || [])
        setCityOpen(true)
      } finally {
        setCityLoading(false)
      }
    }, 500)
  }, [citySearch])

  async function uploadLogo(file: File) {
    if (!file.type.startsWith('image/')) return toast('File harus berupa gambar', 'error')
    if (file.size > 2 * 1024 * 1024) return toast('Ukuran maksimal 2MB', 'error')

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'logos')
      formData.append('storeId', initial.id)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      const url = data.url
      await fetch(`/api/stores/${initial.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ logo_url: url })
      })
      
      up('logo_url', url)
      toast('Logo berhasil diupload')
    } catch (err: any) {
      toast('Gagal upload logo: ' + err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  async function removeLogo() {
    try {
      await fetch(`/api/stores/${initial.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ logo_url: null })
      })
      up('logo_url', '')
      toast('Logo dihapus')
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  async function save() {
    if (!form.name.trim()) return toast('Nama toko wajib diisi', 'error')
    setSaving(true)
    try {
      const res = await fetch(`/api/stores/${initial.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name:            form.name,
          description:     form.description     || null,
          subdomain:       form.subdomain.toLowerCase().replace(/[^a-z0-9-]/g, ''),
          phone:           form.phone           || null,
          whatsapp_number: form.whatsapp_number || null,
          instagram_url:   form.instagram_url   || null,
          address:         form.address         || null,
          city:            form.city            || null,
          province:        form.province        || null,
          postal_code:     form.postal_code     || null,
          is_open:         form.is_open,
          village_code:    selectedVillage?.code  || null,
          village_name:    selectedVillage?.name  || null,
          rajaongkir_origin_city_id:   selectedCity?.id   || null,
          rajaongkir_origin_city_name: selectedCity?.name || null,
        })
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast('Profil tersimpan!')
      onStoreUpdate({ ...initial, ...form, logo_url: form.logo_url || null })
    } catch (err: any) {
      toast('Gagal menyimpan: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 fade-in">

      {/* Logo */}
      <div className="card p-6">
        <h3 className="font-display font-bold text-base mb-4">Logo Toko</h3>
        <div className="flex items-center gap-5">
          <div style={{ width: 80, height: 80, borderRadius: 20, flexShrink: 0, overflow: 'hidden', border: form.logo_url ? '2px solid #E8E6E1' : 'none', background: form.logo_url ? 'transparent' : color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {form.logo_url
              ? <img src={form.logo_url} alt="logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
              : <span style={{ fontWeight: 900, fontSize: 30, color: onColor }}>{form.name[0]}</span>
            }
          </div>
          <div className="flex flex-col gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => { if (e.target.files?.[0]) uploadLogo(e.target.files[0]) }}/>
            <button onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-secondary text-sm flex items-center gap-2" style={{ opacity: uploading ? 0.6 : 1 }}>
              {uploading ? (
                <DuoIcon name="Loader2" size={14} color="currentColor" className="animate-spin" />
              ) : (
                <DuoIcon name="Upload" size={14} color="currentColor" />
              )}
              {uploading ? 'Mengupload…' : 'Upload Logo'}
            </button>
            {form.logo_url && (
              <button onClick={removeLogo} className="btn-danger text-sm">Hapus Logo</button>
            )}
            <p className="text-xs text-[#A3A098]">JPG, PNG, WebP · Maks. 2MB</p>
          </div>
        </div>
      </div>

      {/* Status toko */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-sm">Status Toko</p>
            <p className="text-xs text-[#6B6860] mt-0.5">Tampil di website publik kamu</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`badge ${form.is_open ? 'badge-success' : 'badge-muted'}`}>
              {form.is_open ? 'BUKA' : 'TUTUP'}
            </span>
            <Toggle checked={form.is_open} onChange={() => up('is_open', !form.is_open)}/>
          </div>
        </div>
      </div>

      {/* Info utama */}
      <div className="card p-6">
        <h3 className="font-display font-bold text-base mb-4">Informasi Toko</h3>
        <div className="space-y-4">
          <div>
            <label className="label">Nama Toko *</label>
            <input className="input" value={form.name} onChange={e => up('name', e.target.value)} placeholder="Nama toko kamu"/>
          </div>
          <div>
            <label className="label">Deskripsi</label>
            <textarea className="input resize-none" rows={3} value={form.description}
              onChange={e => up('description', e.target.value)} placeholder="Ceritakan tokomu…"/>
          </div>
          <div>
            <label className="label">Subdomain</label>
            <div className="flex">
              <input className="input rounded-r-none border-r-0" value={form.subdomain}
                onChange={e => up('subdomain', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}/>
              <span className="flex items-center px-4 bg-[#F5F4F1] border border-[#E8E6E1] rounded-r-xl text-sm text-[#6B6860] whitespace-nowrap">{SUBDOMAIN_SUFFIX}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Kontak */}
      <div className="card p-6">
        <h3 className="font-display font-bold text-base mb-4">Kontak</h3>
        <div className="space-y-4">
          <div>
            <label className="label">Nomor Telepon</label>
            <input className="input" type="tel" value={form.phone} onChange={e => up('phone', e.target.value)} placeholder="08xx-xxxx-xxxx"/>
          </div>
          <div>
            <label className="label">WhatsApp</label>
            <div className="flex">
              <span className="flex items-center px-3 bg-[#F5F4F1] border border-[#E8E6E1] border-r-0 rounded-l-xl">
                <DuoIcon name="MessageCircle" size={14} color="#22C55E" />
              </span>
              <input className="input rounded-l-none border-l-0" type="tel" value={form.whatsapp_number}
                onChange={e => up('whatsapp_number', e.target.value)} placeholder="628xx-xxxx-xxxx"/>
            </div>
          </div>
          <div>
            <label className="label">Instagram</label>
            <div className="flex">
              <span className="flex items-center px-3 bg-[#F5F4F1] border border-[#E8E6E1] border-r-0 rounded-l-xl text-sm text-[#6B6860]">@</span>
              <input className="input rounded-l-none border-l-0" value={form.instagram_url}
                onChange={e => up('instagram_url', e.target.value)} placeholder="namatoko"/>
            </div>
          </div>
        </div>
      </div>

      {/* Alamat */}
      <div className="card p-6">
        <h3 className="font-display font-bold text-base mb-4">Alamat Toko</h3>
        <div className="space-y-4">
          <div>
            <label className="label">Jalan / Alamat</label>
            <input className="input" value={form.address} onChange={e => up('address', e.target.value)} placeholder="Jl. Contoh No. 1"/>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Kota / Kecamatan *</label>
              <div className="relative group">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A3A098]">
                  <DuoIcon name="Search" size={16} color="currentColor" />
                </div>
                <input
                  className="input !pl-10 !pr-10"
                  defaultValue={selectedCity?.name || ''}
                  key={selectedCity?.id || 'empty'}
                  onChange={e => {
                    const val = e.target.value;
                    setCitySearch(val);
                    if (!val) setSelectedCity(null);
                  }}
                  onFocus={() => { if (citySuggestions.length > 0) setCityOpen(true) }}
                  onBlur={() => setTimeout(() => setCityOpen(false), 200)}
                  placeholder="Cari Kota/Kecamatan..."
                />
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  {cityLoading && (
                    <DuoIcon name="Loader2" size={14} color="#A3A098" className="animate-spin" />
                  )}
                  {selectedCity && (
                    <DuoIcon name="Check" size={16} color="#16A34A" />
                  )}
                </div>
                {cityOpen && citySuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-[#E8E6E1] rounded-2xl shadow-2xl z-50 max-h-60 overflow-y-auto mt-2 p-1 border-t-0 animate-in fade-in slide-in-from-top-2 duration-200">
                    {citySuggestions.map(c => (
                      <button 
                        key={c.city_id} 
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          
                          const label = c.label || `${c.city_name}, ${c.province}`;
                          
                          // 1. Set ID mapping
                          setSelectedCity({ id: String(c.city_id), name: label });
                          
                          // 2. Clear search text to show formatted selection
                          setCitySearch(label);
                          
                          // 3. Update main form fields
                          setForm(f => ({ 
                            ...f, 
                            city: c.city_name, 
                            province: c.province,
                            postal_code: c.zip_code || f.postal_code
                          }));
                          
                          // 4. Update legacy fields if needed
                          setVillageSearch(c.subdistrict_name || '');
                          
                          setCityOpen(false);
                          toast('Alamat berhasil dipetakan!');
                        }}
                        className="w-full text-left p-4 hover:bg-[#F5F4F1] rounded-xl transition-all border-b border-[#F5F4F1] last:border-0 group/item flex flex-col gap-0.5"
                      >
                        <p className="text-sm font-bold text-[#1A1916] group-hover/item:text-blue-600 transition-colors">{c.label || c.city_name}</p>
                        <p className="text-[11px] text-[#A3A098] font-medium uppercase tracking-wider">{c.province}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-[10px] text-[#60A5FA] mt-1 font-medium">Auto-mapping untuk ongkir otomatis aktif.</p>
            </div>
            <div>
              <label className="label">Provinsi</label>
              <input className="input bg-[#F5F4F1] text-[#6B6860]" value={form.province} readOnly placeholder="DKI Jakarta"/>
            </div>
          </div>
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="label">Kode Pos</label>
              <input className="input" value={form.postal_code} onChange={e => up('postal_code', e.target.value)} placeholder="12345"/>
            </div>
            {/* Village autocomplete (optional backup) */}
            <div className="flex-1">
              <label className="label text-[#A3A098]">Kelurahan (Opsional)</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input !border-[#E8E6E1]"
                  value={villageSearch}
                  onChange={e => { setVillageSearch(e.target.value); setSelectedVillage(null) }}
                  onFocus={() => { if (villageSuggestions.length > 0) setVillageOpen(true) }}
                  onBlur={() => setTimeout(() => setVillageOpen(false), 180)}
                  placeholder="Cari kelurahan..."
                />
                {villageOpen && villageSuggestions.length > 0 && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '1.5px solid #E8E6E1', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: 50, maxHeight: 240, overflowY: 'auto', marginTop: 4 }}>
                    {villageSuggestions.map(v => (
                      <button key={v.code} type="button"
                        onMouseDown={() => {
                          setSelectedVillage({ code: v.code, name: v.name })
                          setVillageSearch(v.name)
                          setVillageOpen(false)
                        }}
                        style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', borderBottom: '1px solid #F5F4F1', fontFamily: 'inherit' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#F5F4F1')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                        <p style={{ fontSize: 13, fontWeight: 600 }}>{v.name}</p>
                        <p style={{ fontSize: 11, color: '#6B6860' }}>{v.district}, {v.city}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="btn text-sm font-bold px-6 py-2.5"
        style={{ background: color, color: onColor, opacity: saving ? 0.7 : 1 }}>
        {saving ? 'Menyimpan…' : 'Simpan Profil'}
      </button>
    </div>
  )
}
